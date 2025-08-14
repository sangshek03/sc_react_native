package com.hiastro; // Use your package name

import android.content.Context;
import android.media.MediaScannerConnection;
import android.net.Uri;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

public class MediaScannerModule extends ReactContextBaseJavaModule {
    private final ReactApplicationContext reactContext;

    public MediaScannerModule(ReactApplicationContext context) {
        super(context);
        this.reactContext = context;
    }

    @Override
    public String getName() {
        return "MediaScanner";
    }

    @ReactMethod
    public void scanFile(String path, String mimeType) {
        MediaScannerConnection.scanFile(
                reactContext,
                new String[]{ path },
                new String[]{ mimeType },
                null
        );
    }
}
