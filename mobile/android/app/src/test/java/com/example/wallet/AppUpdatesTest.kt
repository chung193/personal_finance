package com.example.wallet

import org.junit.Assert.assertFalse
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AppUpdatesTest {
    @Test
    fun integerTagComparesWithVersionCode() {
        assertTrue(isReleaseNewerThanInstalled("v3", installedVersionCode = 2, installedVersionName = "1.1.0"))
        assertFalse(isReleaseNewerThanInstalled("v2", installedVersionCode = 2, installedVersionName = "1.1.0"))
        assertFalse(isReleaseNewerThanInstalled("2", installedVersionCode = 2, installedVersionName = "1.1.0"))
    }

    @Test
    fun semanticTagComparesWithVersionName() {
        assertTrue(isReleaseNewerThanInstalled("v1.1.0", installedVersionCode = 2, installedVersionName = "1.0"))
        assertFalse(isReleaseNewerThanInstalled("v1.1.0", installedVersionCode = 2, installedVersionName = "1.1.0"))
        assertTrue(isReleaseNewerThanInstalled("v1.10.0", installedVersionCode = 2, installedVersionName = "1.9.9"))
        assertFalse(isReleaseNewerThanInstalled("v1.2.0", installedVersionCode = 2, installedVersionName = "1.10.0"))
    }

    @Test
    fun unsupportedTagIsIgnored() {
        assertFalse(isReleaseNewerThanInstalled("android", installedVersionCode = 1, installedVersionName = "1.0"))
        assertFalse(isReleaseNewerThanInstalled("latest", installedVersionCode = 1, installedVersionName = "1.0"))
    }

    @Test
    fun semanticVersionParsingHandlesPrefixAndDefaults() {
        assertEquals(SemanticVersion(1, 2, 0), parseSemanticVersion("v1.2"))
        assertEquals(SemanticVersion(2, 0, 0), parseSemanticVersion("2"))
        assertEquals(SemanticVersion(1, 2, 3), parseSemanticVersion("1.2.3-beta1"))
    }
}
