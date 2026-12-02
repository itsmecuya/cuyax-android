package com.mori.downloader;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;
import org.junit.Test;

/**
 * Runtime proof that cancelling an active OkHttp Call interrupts a blocked
 * response-body read. This exercises OkHttp itself, not the Android bridge
 * registry or Activity lifecycle.
 */
public class OkHttpCancellationRuntimeTest {
    @Test
    public void cancelActiveCallInterruptsBlockedResponseBodyRead() throws Exception {
        CountDownLatch responseStarted = new CountDownLatch(1);
        CountDownLatch allowServerToFinish = new CountDownLatch(1);
        ExecutorService serverExecutor = Executors.newSingleThreadExecutor();
        ExecutorService readerExecutor = Executors.newSingleThreadExecutor();

        try (ServerSocket server = new ServerSocket(0, 1, InetAddress.getByName("127.0.0.1"))) {
            server.setSoTimeout(5000);
            Future<?> serverTask = serverExecutor.submit(() -> {
                try (Socket socket = server.accept()) {
                    socket.setSoTimeout(5000);
                    BufferedReader requestReader = new BufferedReader(
                            new InputStreamReader(socket.getInputStream(), StandardCharsets.US_ASCII));
                    String line;
                    while ((line = requestReader.readLine()) != null && !line.isEmpty()) {
                        // Consume request headers before writing the response.
                    }

                    OutputStream output = socket.getOutputStream();
                    output.write(("HTTP/1.1 200 OK\r\n"
                            + "Content-Type: application/octet-stream\r\n"
                            + "Content-Length: 2\r\n"
                            + "Connection: close\r\n\r\n"
                            + "A").getBytes(StandardCharsets.US_ASCII));
                    output.flush();
                    responseStarted.countDown();

                    if (!allowServerToFinish.await(5, TimeUnit.SECONDS)) {
                        throw new AssertionError("Test did not release the local HTTP server");
                    }
                    output.write('B');
                    output.flush();
                } catch (IOException e) {
                    // A peer disconnect after cancellation is the expected outcome.
                    if (responseStarted.getCount() != 0) {
                        throw new RuntimeException(e);
                    }
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new RuntimeException(e);
                }
            });

            OkHttpClient client = new OkHttpClient.Builder()
                    .connectTimeout(2, TimeUnit.SECONDS)
                    .readTimeout(10, TimeUnit.SECONDS)
                    .build();
            Request request = new Request.Builder()
                    .url("http://127.0.0.1:" + server.getLocalPort() + "/slow-body")
                    .build();
            okhttp3.Call call = client.newCall(request);

            try (Response response = call.execute()) {
                assertEquals(200, response.code());
                ResponseBody body = response.body();
                assertTrue("Server must start the response", responseStarted.await(2, TimeUnit.SECONDS));

                InputStream input = body.byteStream();
                assertEquals('A', input.read());

                Future<Integer> blockedRead = readerExecutor.submit(() -> {
                    return input.read();
                });
                call.cancel();

                try {
                    blockedRead.get(2, TimeUnit.SECONDS);
                    fail("Cancelling the OkHttp Call should interrupt the blocked body read");
                } catch (ExecutionException expected) {
                    assertTrue("Blocked read must fail with IOException",
                            expected.getCause() instanceof IOException);
                }
            } finally {
                allowServerToFinish.countDown();
            }

            serverTask.get(3, TimeUnit.SECONDS);
        } finally {
            allowServerToFinish.countDown();
            readerExecutor.shutdownNow();
            serverExecutor.shutdownNow();
            readerExecutor.awaitTermination(2, TimeUnit.SECONDS);
            serverExecutor.awaitTermination(2, TimeUnit.SECONDS);
        }
    }
}
