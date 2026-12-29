package io.github.ha3dhomeapp.tv;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.view.KeyEvent;
import android.view.View;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.TextView;
import java.util.concurrent.TimeUnit;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowLooper;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class MainActivityTest {
    private MainActivity app;
    @Before public void open() { app = Robolectric.buildActivity(MainActivity.class).setup().get(); }

    private boolean shows(int id) { View v = app.findViewById(id); return v != null && v.isShown(); }
    private WebView web() { return app.findViewById(R.id.web); }
    private void type(String s) { ((EditText) app.findViewById(R.id.address)).setText(s); app.findViewById(R.id.open).performClick(); }

    @Test public void firstStartAsksForTheAddress() { assertTrue(shows(R.id.address)); assertFalse(shows(R.id.web)); }

    @Test public void wrongAddressIsExplainedAndCanBeCorrected() {
        type("http://casa.example");
        assertTrue(shows(R.id.address)); assertTrue(shows(R.id.problem));
        assertEquals("http://casa.example", ((EditText) app.findViewById(R.id.address)).getText().toString());
        type("casa.example/p.html");
        assertEquals("https://casa.example/p.html?tv=1", shadowOf(web()).getLastLoadedUrl());
    }
    @Test public void theAddressIsRemembered() {
        type("casa.example/p.html");
        ActivityController<MainActivity> again = Robolectric.buildActivity(MainActivity.class).setup();
        assertEquals("https://casa.example/p.html?tv=1", shadowOf((WebView) again.get().findViewById(R.id.web)).getLastLoadedUrl());
    }
    @Test public void noConnectionShowsAMessageAndRetries() {
        type("casa.example/p.html");
        app.showError(app.getString(R.string.no_connection));
        assertTrue(shows(R.id.retry)); assertTrue(shows(R.id.change)); assertFalse(shows(R.id.web));
        assertTrue(app.findViewById(R.id.retry).isFocused());
        app.pageFinished(); // the browser also reports "finished" after a failure
        assertTrue(shows(R.id.retry));
        app.findViewById(R.id.retry).performClick();
        assertFalse(shows(R.id.retry));
        assertEquals("https://casa.example/p.html?tv=1", shadowOf(web()).getLastLoadedUrl());
    }
    @Test public void changeAddressKeepsTheOldOneInTheBox() {
        type("casa.example/p.html"); app.showError("x"); app.findViewById(R.id.change).performClick();
        assertTrue(shows(R.id.address));
        assertEquals("https://casa.example/p.html?tv=1", ((EditText) app.findViewById(R.id.address)).getText().toString());
    }
    private String message() { return ((TextView) app.findViewById(R.id.message)).getText().toString(); }

    @Test public void aSlowServerEndsInAMessage() {
        type("casa.example/p.html");
        ShadowLooper.idleMainLooper(31, TimeUnit.SECONDS);
        assertTrue(shows(R.id.retry)); assertEquals(app.getString(R.string.no_connection), message());
    }
    @Test public void leavingForAnotherSiteIsExplained() {
        type("casa.example/p.html");
        assertTrue(app.refuse("https://www.casa.example/p.html")); assertTrue(message().contains("www.casa.example")); assertTrue(shows(R.id.retry));
        app.findViewById(R.id.retry).performClick();
        assertFalse(app.refuse("https://casa.example/auth")); assertFalse(shows(R.id.retry));
    }
    @Test public void withoutTvModeThePanelIsNeverShown() {
        type("casa.example/p.html");
        app.pageKind("lost"); assertFalse(shows(R.id.web)); assertFalse(shows(R.id.retry)); // first time: opens the address again
        app.pageKind("lost"); assertFalse(shows(R.id.web)); assertTrue(shows(R.id.retry));
    }
    @Test public void anOldBrowserIsExplained() {
        type("casa.example/p.html"); app.pageKind("old");
        assertEquals(app.getString(R.string.old_browser), message()); assertTrue(shows(R.id.retry));
    }
    @Test public void panelAndLoginPagesAreShown() {
        type("casa.example/p.html"); app.pageKind("login"); assertTrue(shows(R.id.web)); app.pageKind("tv"); assertTrue(shows(R.id.web));
    }
    @Test public void aLateErrorDoesNotInterruptTyping() {
        type("casa.example/p.html"); app.askAddress(); ((EditText) app.findViewById(R.id.address)).setText("nova.example");
        app.showError("x"); app.pageKind("tv"); ShadowLooper.idleMainLooper(31, TimeUnit.SECONDS);
        assertTrue(shows(R.id.address)); assertEquals("nova.example", ((EditText) app.findViewById(R.id.address)).getText().toString());
    }
    @Test public void onlyThePanelsOwnSiteOpens() {
        type("casa.example/p.html");
        assertFalse(app.blocks("https://casa.example/auth/authorize")); assertTrue(app.blocks("https://other.example/"));
    }
    @Test public void okIsSentAsEnterOnlyOnThePanel() {
        KeyEvent ok = new KeyEvent(1, 2, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DPAD_CENTER, 3);
        assertEquals(KeyEvent.KEYCODE_DPAD_CENTER, app.translate(ok, false).getKeyCode());
        assertEquals(KeyEvent.KEYCODE_ENTER, app.translate(ok, true).getKeyCode()); assertEquals(3, app.translate(ok, true).getRepeatCount());
    }
    @Test public void theBrowserIsLockedDown() {
        type("casa.example/p.html");
        assertTrue(web().getSettings().getJavaScriptEnabled()); assertTrue(web().getSettings().getDomStorageEnabled());
        assertFalse(web().getSettings().getAllowFileAccess()); assertFalse(web().getSettings().getAllowContentAccess());
    }
}
