package com.hiastro;

import android.content.Context;
import android.telephony.PhoneStateListener;
import android.telephony.TelephonyManager;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import com.facebook.react.modules.core.DeviceEventManagerModule;

import javax.annotation.Nullable;

public class CallStateModule extends ReactContextBaseJavaModule {
    private final ReactApplicationContext reactContext;
    private TelephonyManager telephonyManager;
    private PhoneStateListener phoneStateListener;

    public CallStateModule(ReactApplicationContext context) {
        super(context);
        this.reactContext = context;
    }

    @Override
    public String getName() {
        return "CallState";
    }

    @ReactMethod
    public void isOnCall(Promise promise) {
        try {
            TelephonyManager tm = (TelephonyManager) reactContext.getSystemService(Context.TELEPHONY_SERVICE);
            if (tm != null) {
                int callState = tm.getCallState();
                boolean onCall = (callState == TelephonyManager.CALL_STATE_OFFHOOK || callState == TelephonyManager.CALL_STATE_RINGING);
                promise.resolve(onCall);
            } else {
                promise.resolve(false);
            }
        } catch (Exception e) {
            promise.reject("ERROR", e);
        }
    }

    @ReactMethod
    public void startListening() {
        if (telephonyManager == null) {
            telephonyManager = (TelephonyManager) reactContext.getSystemService(Context.TELEPHONY_SERVICE);
        }

        if (phoneStateListener == null) {
            phoneStateListener = new PhoneStateListener() {
                @Override
                public void onCallStateChanged(int state, @Nullable String phoneNumber) {
                    String status = "Idle";
                    switch (state) {
                        case TelephonyManager.CALL_STATE_RINGING:
                            status = "Ringing";
                            break;
                        case TelephonyManager.CALL_STATE_OFFHOOK:
                            status = "Offhook"; // ongoing call
                            break;
                        case TelephonyManager.CALL_STATE_IDLE:
                            status = "Idle"; // call ended
                            break;
                    }
                    sendEvent(status);
                }
            };
            telephonyManager.listen(phoneStateListener, PhoneStateListener.LISTEN_CALL_STATE);
        }
    }

    @ReactMethod
    public void stopListening() {
        if (telephonyManager != null && phoneStateListener != null) {
            telephonyManager.listen(phoneStateListener, PhoneStateListener.LISTEN_NONE);
            phoneStateListener = null;
        }
    }

    private void sendEvent(String state) {
        reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit("CallStatusChanged", state);
    }
}
