package com.mori.downloader;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.fail;

import java.io.File;
import java.io.IOException;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class DownloadPathPolicyTest {
    @Rule public TemporaryFolder temp = new TemporaryFolder();

    @Test
    public void allowsNestedFolderInsideSharedStorage() throws Exception {
        File root = temp.newFolder("storage");
        File nested = new File(root, "CUYAX/TikTok");
        assertEquals(nested.getCanonicalFile(),
                DownloadPathPolicy.resolveDirectory(root, nested));
    }

    @Test
    public void rejectsTraversalOutsideSharedStorage() throws Exception {
        File root = temp.newFolder("storage");
        File outside = new File(root, "../outside");
        assertRejected(root, outside);
    }

    @Test
    public void rejectsSiblingWhoseNameOnlySharesRootPrefix() throws Exception {
        File root = temp.newFolder("storage");
        File sibling = new File(root.getParentFile(), root.getName() + "-escape");
        assertRejected(root, sibling);
    }

    @Test
    public void allowsOnlyDirectOutputChildren() throws Exception {
        File root = temp.newFolder("storage");
        File folder = new File(root, "CUYAX");
        assertEquals(new File(folder, "video.mp4").getCanonicalFile(),
                DownloadPathPolicy.requireDirectChild(folder, new File(folder, "video.mp4")));
    }

    @Test
    public void rejectsNestedOutputPath() throws Exception {
        File root = temp.newFolder("storage");
        File folder = new File(root, "CUYAX");
        assertRejectedChild(folder, new File(folder, "nested/video.mp4"));
    }

    @Test
    public void rejectsTraversalInOutputFileName() throws Exception {
        File root = temp.newFolder("storage");
        File folder = new File(root, "CUYAX");
        assertRejectedChild(folder, new File(folder, "../outside.txt"));
    }

    @Test
    public void rejectsAbsoluteOutputFileNameOutsideFolder() throws Exception {
        File root = temp.newFolder("storage");
        File folder = new File(root, "CUYAX");
        File outside = new File(root, "outside.txt");
        assertRejectedChild(folder, outside);
    }

    private void assertRejected(File root, File target) throws Exception {
        try {
            DownloadPathPolicy.resolveDirectory(root, target);
            fail("Expected path outside shared storage to be rejected");
        } catch (IOException expected) {
            // expected
        }
    }

    private void assertRejectedChild(File folder, File target) throws Exception {
        try {
            DownloadPathPolicy.requireDirectChild(folder, target);
            fail("Expected non-child output path to be rejected");
        } catch (IOException expected) {
            // expected
        }
    }
}
