package com.mori.downloader;

import java.io.File;
import java.io.IOException;

/** Constrains native file operations exposed to the WebView to shared storage. */
final class SharedStoragePathPolicy {
    private SharedStoragePathPolicy() {}

    static File requireExistingFile(File storageRoot, File candidate) throws IOException {
        File canonicalRoot = storageRoot.getCanonicalFile();
        File canonicalCandidate = candidate.getCanonicalFile();
        if (!isDescendant(canonicalRoot, canonicalCandidate) || !canonicalCandidate.isFile()) {
            throw new IOException("File must be an existing regular file inside shared storage");
        }
        return canonicalCandidate;
    }

    static File requireExistingDirectory(File storageRoot, File candidate) throws IOException {
        File canonicalRoot = storageRoot.getCanonicalFile();
        File canonicalCandidate = candidate.getCanonicalFile();
        if ((!canonicalRoot.equals(canonicalCandidate) && !isDescendant(canonicalRoot, canonicalCandidate))
                || !canonicalCandidate.isDirectory()) {
            throw new IOException("Folder must be an existing directory inside shared storage");
        }
        return canonicalCandidate;
    }

    private static boolean isDescendant(File canonicalRoot, File candidate) {
        return candidate.getPath().startsWith(canonicalRoot.getPath() + File.separator);
    }
}
