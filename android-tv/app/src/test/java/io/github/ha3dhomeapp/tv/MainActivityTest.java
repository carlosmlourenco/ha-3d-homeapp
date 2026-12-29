package io.github.ha3dhomeapp.tv;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.view.KeyEvent;
import android.view.View;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.TextView;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;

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
