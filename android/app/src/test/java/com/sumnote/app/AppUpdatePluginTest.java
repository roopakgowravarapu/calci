package com.sumnote.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class AppUpdatePluginTest {

    @Test
    public void extractCommitShaFromAtom_parsesSha() {
        String xml = "<entry><id>tag:github.com,2008:Grit::Commit/7a9b73b35ba0dfb41ad39e2e1b354a3e63f41209</id></entry>";
        assertEquals("7a9b73b35ba0dfb41ad39e2e1b354a3e63f41209", AppUpdatePlugin.extractCommitShaFromAtom(xml));
        assertNull(AppUpdatePlugin.extractCommitShaFromAtom("<entry></entry>"));
    }

    @Test
    public void extractReleaseNotesFromHtml_extractsVersionSpecificBullets() {
        String html = "<div data-pjax=\"true\" data-test-selector=\"body-content\" class=\"markdown-body\">"
            + "<p><strong>What's new in Version 1.4.7</strong> (2026-12-25)</p>"
            + "<ul>"
            + "<li>Restored the compact SumNote footer card &amp; What&#39;s New pop-up.</li>"
            + "<li>Improved automatic startup update detection.</li>"
            + "</ul>"
            + "</div>";
        String expected = "Restored the compact SumNote footer card & What's New pop-up.\n"
            + "Improved automatic startup update detection.";
        assertEquals(expected, AppUpdatePlugin.extractReleaseNotesFromHtml(html));
    }

    @Test
    public void compareSemver_handlesMultiDigitVersions() {
        assertEquals(1, AppUpdatePlugin.compareSemver("1.4.10", "1.4.9"));
        assertEquals(-1, AppUpdatePlugin.compareSemver("1.4.9", "1.4.10"));
        assertEquals(0, AppUpdatePlugin.compareSemver("v1.4.10", "1.4.10"));
    }
}
