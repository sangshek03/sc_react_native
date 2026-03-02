package com.hiastro;

import android.content.Context;
import android.telephony.PhoneStateListener;
import android.telephony.TelephonyManager;

import androidx.annotation.Nullable;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import com.facebook.react.modules.core.DeviceEventManagerModule;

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

    /**
     * Start listening to real cellular call state only
     */
    @ReactMethod
    public void startListening() {
        if (telephonyManager == null) {
            telephonyManager =
                    (TelephonyManager) reactContext.getSystemService(Context.TELEPHONY_SERVICE);
        }

        if (phoneStateListener == null) {
            phoneStateListener = new PhoneStateListener() {
                @Override
                public void onCallStateChanged(int state, @Nullable String phoneNumber) {
                    sendEvent(convertCallState(state));
                }
            };

            telephonyManager.listen(
                    phoneStateListener,
                    PhoneStateListener.LISTEN_CALL_STATE
            );

            // Initial state check
            int currentState = telephonyManager.getCallState();
            sendEvent(convertCallState(currentState));
        }
    }

    /**
     * Stop listening
     */
    @ReactMethod
    public void stopListening() {
        if (telephonyManager != null && phoneStateListener != null) {
            telephonyManager.listen(phoneStateListener, PhoneStateListener.LISTEN_NONE);
            phoneStateListener = null;
        }
    }

    /**
     * Check if real cellular call is active
     */
    @ReactMethod
    public void isAnyCallActive(Promise promise) {
        try {
            if (telephonyManager == null) {
                telephonyManager =
                        (TelephonyManager) reactContext.getSystemService(Context.TELEPHONY_SERVICE);
            }

            int state = telephonyManager.getCallState();

            boolean isCallActive =
                    state == TelephonyManager.CALL_STATE_RINGING ||
                            state == TelephonyManager.CALL_STATE_OFFHOOK;

            promise.resolve(isCallActive);

        } catch (Exception e) {
            promise.reject("ERROR", e);
        }
    }

    /**
     * Convert call state to readable string
     */
    private String convertCallState(int state) {
        switch (state) {
            case TelephonyManager.CALL_STATE_RINGING:
                return "Ringing";
            case TelephonyManager.CALL_STATE_OFFHOOK:
                return "Offhook";
            case TelephonyManager.CALL_STATE_IDLE:
            default:
                return "Idle";
        }
    }

    /**
     * Send event to JS
     */
    private void sendEvent(String state) {
        if (reactContext.hasActiveCatalystInstance()) {
            reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                    .emit("CallStatusChanged", state);
        }
    }
}
