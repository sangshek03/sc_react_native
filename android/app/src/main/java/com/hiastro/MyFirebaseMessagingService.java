package com.hiastro;


import android.util.Log;
import androidx.annotation.NonNull;

import com.facebook.react.HeadlessJsTaskService;
import com.facebook.react.ReactApplication;
import com.facebook.react.ReactNativeHost;
import com.facebook.react.ReactInstanceManager;
import com.facebook.react.bridge.ReactContext;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import android.content.Intent;

public class MyFirebaseMessagingService extends FirebaseMessagingService {

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        Log.d("FCM", "Message received: " + remoteMessage.getData());

        // Pass data payload to React Native Headless JS
        if (!remoteMessage.getData().isEmpty()) {
            Intent intent = new Intent(getApplicationContext(), MyHeadlessService.class);
            intent.putExtra("data", remoteMessage.getData().toString());
            getApplicationContext().startService(intent);
            HeadlessJsTaskService.acquireWakeLockNow(getApplicationContext());
        }
    }
}
