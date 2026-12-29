package io.github.ha3dhomeapp.tv;

import static org.junit.Assert.*;
import org.junit.Test;

public class PanelAddressTest {
    private static void same(String expected, String input) { assertEquals(expected, PanelAddress.normalize(input)); }
    private static void bad(String input) { assertThrows(input, IllegalArgumentException.class, () -> PanelAddress.normalize(input)); }

    @Test public void addsHttpsAndTvMode() {
        same("https://casa.example/p.html?tv=1", "casa.example/p.html");
        same("https://casa.example/p.html?tv=1", "  https://casa.example/p.html ");
        same("https://casa.example:8443/p.html?tv=1", "casa.example:8443/p.html");
        same("https://casa.example/p.html?tv=1", "HTTPS://casa.example/p.html");
        same("https://casa.example/p.html?a=1&tv=1#x", "https://casa.example/p.html?a=1#x");
    }
    @Test public void keepsTvModeAndPalette() {
        same("https://casa.example/p.html?tv=1", "https://casa.example/p.html?tv=1");
        same("https://casa.example/p.html?tv=1&palette=b", "https://casa.example/p.html?tv=1&palette=b");
    }
    @Test public void refusesWhatIsNotASafeAddress() {
        for (String s : new String[]{"", "   ", null, "http://casa.example", "javascript:alert(1)", "file:///sdcard/a.html", "https://", "casa example", "https://user:pass@casa.example/"}) bad(s);
    }
    @Test public void sameSite() {
        assertTrue(PanelAddress.sameSite("https://casa.example/a", "https://casa.example/auth"));
        assertTrue(PanelAddress.sameSite("https://casa.example/a", "https://CASA.example:443/auth"));
        assertFalse(PanelAddress.sameSite("https://casa.example/a", "https://casa.example.evil/"));
        assertFalse(PanelAddress.sameSite("https://casa.example/a", "http://casa.example/"));
        assertFalse(PanelAddress.sameSite("https://casa.example/a", "https://casa.example:8443/"));
        assertFalse(PanelAddress.sameSite("https://casa.example/a", "intent://x"));
        assertFalse(PanelAddress.sameSite("https://casa.example/a", "not an address"));
    }
}
