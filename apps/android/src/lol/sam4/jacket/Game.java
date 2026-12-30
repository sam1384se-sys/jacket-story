package lol.sam4.jacket;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Shows the game from the files inside the package. Nothing is ever fetched from a network. */
public class Game extends Activity {
  // A host name that Android keeps for files inside an app. Saves belong to it.
  static final String HOST = "appassets.androidplatform.net";
  static final String HOME = "https://" + HOST + "/index.html";
  // The first Chrome that can draw the whole game.
  static final int OLDEST = 87;

  private FrameLayout frame;
  private WebView view;

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(p);
    }
    frame = new FrameLayout(this);
    frame.setBackgroundColor(Color.rgb(7, 16, 27));
    setContentView(frame);
    open();
  }

  private void open() {
    view = new WebView(this);
    view.setBackgroundColor(Color.rgb(7, 16, 27));
    view.setOverScrollMode(View.OVER_SCROLL_NEVER);
    view.setVerticalScrollBarEnabled(false);
    view.setHorizontalScrollBarEnabled(false);
    WebSettings s = view.getSettings();
    if (version(s.getUserAgentString()) < OLDEST) {
      view.destroy();
      view = null;
      explain();
      return;
    }
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setBlockNetworkLoads(true);
    // The phone's own text size would break the panels of the game.
    s.setTextZoom(100);
    s.setSupportZoom(false);
    view.setWebChromeClient(new WebChromeClient());
    view.setWebViewClient(new Files());
    frame.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    view.setFocusable(true);
    view.setFocusableInTouchMode(true);
    view.requestFocus();
    view.loadUrl(HOME);
  }

  static int version(String agent) {
    Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(agent == null ? "" : agent);
    return m.find() ? Integer.parseInt(m.group(1)) : 0;
  }

  private void explain() {
    TextView t = new TextView(this);
    t.setText(R.string.old_view);
    t.setTextColor(Color.rgb(255, 228, 178));
    t.setTextSize(18);
    t.setGravity(Gravity.CENTER);
    t.setPadding(60, 60, 60, 60);
    frame.addView(t);
  }

  private void fill() {
    getWindow().getDecorView().setSystemUiVisibility(
        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override
  public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) fill();
  }

  @Override
  protected void onPause() {
    // The page hides here, so the game pauses and saves itself.
    if (view != null) view.onPause();
    super.onPause();
  }

  @Override
  protected void onResume() {
    super.onResume();
    if (view != null) view.onResume();
    fill();
  }

  @Override
  protected void onDestroy() {
    if (view != null) {
      frame.removeView(view);
      view.destroy();
      view = null;
    }
    super.onDestroy();
  }

  @Override
  public boolean dispatchKeyEvent(KeyEvent e) {
    // Android turns the circle button of a controller into "back". The game reads that button itself.
    boolean pad = (e.getSource() & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD;
    if (pad && e.getKeyCode() == KeyEvent.KEYCODE_BACK) return true;
    return super.dispatchKeyEvent(e);
  }

  @Override
  public void onBackPressed() {
    if (view == null) {
      super.onBackPressed();
      return;
    }
    view.evaluateJavascript(
        "(()=>{const t=document.getElementById('title');if(t&&t.getClientRects().length)return 1;"
            + "dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));return 0})()",
        new ValueCallback<String>() {
          @Override
          public void onReceiveValue(String atTitle) {
            if ("1".equals(atTitle)) finish();
          }
        });
  }

  /** Answers every request of the page from the assets folder. */
  private class Files extends WebViewClient {
    @Override
    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      return !HOST.equals(r.getUrl().getHost());
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      return serve(getAssets(), r.getUrl());
    }

    @Override
    public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      // A phone short of memory may stop the page. The story saves itself, so start it again.
      frame.removeView(v);
      v.destroy();
      if (v == view) open();
      return true;
    }
  }

  static WebResourceResponse serve(AssetManager assets, Uri uri) {
    Map<String, String> head = new HashMap<String, String>();
    head.put("Cache-Control", "no-cache");
    String path = uri.getPath();
    if (HOST.equals(uri.getHost()) && path != null && !path.contains("..")) {
      if (path.equals("/")) path = "/index.html";
      try {
        InputStream in = assets.open("game" + path);
        return new WebResourceResponse(type(path), text(path) ? "utf-8" : null, 200, "OK", head, in);
      } catch (IOException e) {
        // Not one of ours.
      }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", head, new ByteArrayInputStream(new byte[0]));
  }

  static boolean text(String path) {
    return path.endsWith(".html") || path.endsWith(".js") || path.endsWith(".css") || path.endsWith(".txt") || path.endsWith(".webmanifest");
  }

  static String type(String path) {
    String[][] types = {
      {".html", "text/html"}, {".js", "text/javascript"}, {".css", "text/css"}, {".txt", "text/plain"},
      {".webmanifest", "application/manifest+json"}, {".glb", "model/gltf-binary"}, {".webp", "image/webp"},
      {".png", "image/png"}, {".mp3", "audio/mpeg"}, {".ogg", "audio/ogg"}, {".woff2", "font/woff2"},
    };
    for (String[] t : types) if (path.endsWith(t[0])) return t[1];
    return "application/octet-stream";
  }
}
