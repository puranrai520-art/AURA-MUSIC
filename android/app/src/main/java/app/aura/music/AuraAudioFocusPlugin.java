package app.aura.music;

import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AuraAudioFocus")
public class AuraAudioFocusPlugin extends Plugin {
    private static AuraAudioFocusPlugin activeInstance;

    private AudioManager audioManager;
    private AudioFocusRequest focusRequest;
    private String lastTitle = "AURA Music";
    private String lastArtist = "Streaming";

    private final AudioManager.OnAudioFocusChangeListener focusChangeListener = focusChange -> {
        JSObject payload = new JSObject();
        if (focusChange == AudioManager.AUDIOFOCUS_LOSS || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
            payload.put("state", "pause");
            payload.put(
                "reason",
                focusChange == AudioManager.AUDIOFOCUS_LOSS ? "audiofocus_loss" : "audiofocus_transient"
            );
            notifyListeners("audioFocusChange", payload);
            updateServiceNotification(lastTitle, lastArtist, false);
        } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
            payload.put("state", "duck");
            payload.put("reason", "audiofocus_duck");
            notifyListeners("audioFocusChange", payload);
        } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
            payload.put("state", "resume");
            payload.put("reason", "audiofocus_gain");
            notifyListeners("audioFocusChange", payload);
        }
    };

    @Override
    public void load() {
        activeInstance = this;
        audioManager = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    @Override
    protected void handleOnDestroy() {
        if (activeInstance == this) {
            activeInstance = null;
        }
        abandonAudioFocus();
        super.handleOnDestroy();
    }

    public static void dispatchRemoteControl(String action) {
        if (activeInstance == null) return;
        JSObject payload = new JSObject();
        payload.put("action", action);
        activeInstance.notifyListeners("mediaControlAction", payload);
    }

    @PluginMethod
    public void requestPlay(PluginCall call) {
        lastTitle = call.getString("title", lastTitle);
        lastArtist = call.getString("artist", lastArtist);

        boolean granted = requestAudioFocus();
        if (granted) {
            updateServiceNotification(lastTitle, lastArtist, true);
        }

        JSObject res = new JSObject();
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void notifyPaused(PluginCall call) {
        lastTitle = call.getString("title", lastTitle);
        lastArtist = call.getString("artist", lastArtist);
        updateServiceNotification(lastTitle, lastArtist, false);
        call.resolve();
    }

    @PluginMethod
    public void releaseFocus(PluginCall call) {
        abandonAudioFocus();
        Intent stopIntent = new Intent(getContext(), AuraMediaService.class);
        stopIntent.setAction(AuraMediaService.ACTION_STOP);
        getContext().startService(stopIntent);
        call.resolve();
    }

    private boolean requestAudioFocus() {
        if (audioManager == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (focusRequest == null) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build();
                focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(true)
                    .setWillPauseWhenDucked(true)
                    .setOnAudioFocusChangeListener(focusChangeListener)
                    .build();
            }
            return audioManager.requestAudioFocus(focusRequest) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        } else {
            return audioManager.requestAudioFocus(
                focusChangeListener,
                AudioManager.STREAM_MUSIC,
                AudioManager.AUDIOFOCUS_GAIN
            ) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        }
    }

    private void abandonAudioFocus() {
        if (audioManager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (focusRequest != null) {
                audioManager.abandonAudioFocusRequest(focusRequest);
            }
        } else {
            audioManager.abandonAudioFocus(focusChangeListener);
        }
    }

    private void updateServiceNotification(String title, String artist, boolean playing) {
        Intent intent = new Intent(getContext(), AuraMediaService.class);
        intent.setAction(AuraMediaService.ACTION_UPDATE);
        intent.putExtra(AuraMediaService.EXTRA_TITLE, title);
        intent.putExtra(AuraMediaService.EXTRA_ARTIST, artist);
        intent.putExtra(AuraMediaService.EXTRA_PLAYING, playing);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && playing) {
            ContextCompat.startForegroundService(getContext(), intent);
        } else {
            getContext().startService(intent);
        }
    }
}
