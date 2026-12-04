package com.mori.downloader;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.fail;

import java.io.File;
import java.io.IOException;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class SharedStoragePathPolicyTest {
    @Rule public TemporaryFolder temp = new TemporaryFolder();

    @Test
    public void allowsExistingFileInsideSharedStorage() throws Exception {
        File root = temp.newFolder("shared");
        File file = new File(root, "Download/CUYAX/video.mp4");
        assertTrueDirectory(file.getParentFile());
        if (!file.createNewFile()) throw new IOException("Unable to create test file");
        assertEquals(file.getCanonicalFile(),
                SharedStoragePathPolicy.requireExistingFile(root, file));
    }

    @Test
    public void rejectsPrivateOrSiblingPathsOutsideSharedStorage() throws Exception {
        File root = temp.newFolder("shared");
        File privateFile = new File(temp.getRoot(), "private.db");
        assertTrueDirectory(privateFile.getParentFile());
        assertRejectedFile(root, privateFile);
    }

    @Test
    public void rejectsDirectoriesWhereFilesAreRequired() throws Exception {
        File root = temp.newFolder("shared");
        File directory = temp.newFolder("nested");
        assertRejectedFile(root, directory);
    }

    @Test
    public void allowsSharedStorageRootAsFolderButNotOutsideFolder() throws Exception {
        File root = temp.newFolder("shared");
        assertEquals(root.getCanonicalFile(),
                SharedStoragePathPolicy.requireExistingDirectory(root, root));
        File outside = temp.newFolder("outside");
        assertRejectedDirectory(root, outside);
    }

    private void assertTrueDirectory(File directory) throws IOException {
        if (!directory.exists() && !directory.mkdirs() && !directory.isDirectory()) {
            throw new IOException("Unable to create test directory");
        }
    }

    private void assertRejectedFile(File root, File candidate) throws Exception {
        try {
            SharedStoragePathPolicy.requireExistingFile(root, candidate);
            fail("Expected path outside shared storage or non-file to be rejected");
        } catch (IOException expected) {}
    }

    private void assertRejectedDirectory(File root, File candidate) throws Exception {
        try {
            SharedStoragePathPolicy.requireExistingDirectory(root, candidate);
            fail("Expected path outside shared storage to be rejected");
        } catch (IOException expected) {}
    }
}
