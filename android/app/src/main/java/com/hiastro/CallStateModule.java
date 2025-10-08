package com.hiastro;

import android.content.Context;
import android.media.AudioManager;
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
    private AudioManager audioManager;
    private AudioManager.OnAudioFocusChangeListener audioFocusChangeListener;
    private boolean voipActive = false;

    public CallStateModule(ReactApplicationContext context) {
        super(context);
        this.reactContext = context;
    }

    @Override
    public String getName() {
        return "CallState";
    }

    /**
     * Start listening to both cellular and VoIP calls.
     */
    @ReactMethod
    public void startListening() {
        // Initialize TelephonyManager
        if (telephonyManager == null) {
            telephonyManager = (TelephonyManager) reactContext.getSystemService(Context.TELEPHONY_SERVICE);
        }

        // Initialize AudioManager
        if (audioManager == null) {
            audioManager = (AudioManager) reactContext.getSystemService(Context.AUDIO_SERVICE);
        }

        // --- Cellular call listener ---
        if (phoneStateListener == null) {
            phoneStateListener = new PhoneStateListener() {
                @Override
                public void onCallStateChanged(int state, @Nullable String phoneNumber) {
                    String status = convertCallState(state);
                    sendEvent(status);
                }
            };
            telephonyManager.listen(phoneStateListener, PhoneStateListener.LISTEN_CALL_STATE);

            // Manual check after short delay to catch cold start
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
                int callState = telephonyManager.getCallState();
                sendEvent(convertCallState(callState));
            }, 300);
        }

        // --- VoIP detection via Audio Focus ---
        if (audioFocusChangeListener == null) {
            audioFocusChangeListener = focusChange -> {
                switch (focusChange) {
                    case AudioManager.AUDIOFOCUS_LOSS:
                    case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT:
                    case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK:
                        if (!voipActive) {
                            voipActive = true;
                            sendEvent("Voip");
                        }
                        break;
                    case AudioManager.AUDIOFOCUS_GAIN:
                        if (voipActive) {
                            voipActive = false;
                            sendEvent("Idle");
                        }
                        break;
                }
            };

            audioManager.requestAudioFocus(
                    audioFocusChangeListener,
                    AudioManager.STREAM_VOICE_CALL,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
            );
        }
    }

    /**
     * Stop listening to calls.
     */
    @ReactMethod
    public void stopListening() {
        if (telephonyManager != null && phoneStateListener != null) {
            telephonyManager.listen(phoneStateListener, PhoneStateListener.LISTEN_NONE);
            phoneStateListener = null;
        }
        if (audioManager != null && audioFocusChangeListener != null) {
            audioManager.abandonAudioFocus(audioFocusChangeListener);
            audioFocusChangeListener = null;
        }
    }

    /**
     * Check if any call (cellular or VoIP) is currently active.
     */
    @ReactMethod
    public void isAnyCallActive(Promise promise) {
        try {
            boolean onCall = false;
            if (telephonyManager != null) {
                int callState = telephonyManager.getCallState();
                onCall = callState == TelephonyManager.CALL_STATE_OFFHOOK
                        || callState == TelephonyManager.CALL_STATE_RINGING;
            }
            if (voipActive) onCall = true;

            promise.resolve(onCall);
        } catch (Exception e) {
            promise.reject("ERROR", e);
        }
    }

    /**
     * Convert TelephonyManager call state to readable string
     */
    private String convertCallState(int state) {
        switch (state) {
            case TelephonyManager.CALL_STATE_RINGING: return "Ringing";
            case TelephonyManager.CALL_STATE_OFFHOOK: return "Offhook";
            case TelephonyManager.CALL_STATE_IDLE: return "Idle";
            default: return "Idle";
        }
    }

    /**
     * Send event to JS side
     */
    private void sendEvent(String state) {
        if (reactContext.hasActiveCatalystInstance()) {
            reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                    .emit("CallStatusChanged", state);
        }
    }
}
