package com.mori.downloader;

import java.io.File;
import java.io.IOException;

/** Canonical-path policy for user-configurable shared-storage download folders. */
final class DownloadPathPolicy {
    private DownloadPathPolicy() {}

    static File resolveDirectory(File storageRoot, File requestedDirectory) throws IOException {
        File root = storageRoot.getCanonicalFile();
        File directory = requestedDirectory.getCanonicalFile();
        String rootPath = root.getPath();
        if (!directory.getPath().startsWith(rootPath + File.separator)) {
            throw new IOException("Download folder must stay inside shared storage");
        }
        return directory;
    }

    static File requireDirectChild(File canonicalDirectory, File candidate) throws IOException {
        File directory = canonicalDirectory.getCanonicalFile();
        File canonicalCandidate = candidate.getCanonicalFile();
        if (!directory.equals(canonicalCandidate.getParentFile())) {
            throw new IOException("Download output must be a direct child of its folder");
        }
        return canonicalCandidate;
    }
}
