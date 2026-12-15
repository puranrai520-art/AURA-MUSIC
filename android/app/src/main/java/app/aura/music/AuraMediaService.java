package app.aura.music;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

public class AuraMediaService extends Service {
    public static volatile boolean isServicePlaying = false;

    public static final String CHANNEL_ID = "aura_media_playback_channel";
    public static final int NOTIFICATION_ID = 7701;

    public static final String ACTION_UPDATE = "app.aura.music.ACTION_UPDATE";
    public static final String ACTION_TOGGLE_PLAY = "app.aura.music.ACTION_TOGGLE_PLAY";
    public static final String ACTION_PREV = "app.aura.music.ACTION_PREV";
    public static final String ACTION_NEXT = "app.aura.music.ACTION_NEXT";
    public static final String ACTION_STOP = "app.aura.music.ACTION_STOP";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_ARTIST = "artist";
    public static final String EXTRA_PLAYING = "playing";

    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private MediaSession mediaSession;
    private String currentTitle = "AURA Music";
    private String currentArtist = "Streaming Live";
    private boolean currentPlaying = false;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "AURA::MediaPlaybackLock");
            wakeLock.setReferenceCounted(false);
        }

        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) {
            int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
            wifiLock = wm.createWifiLock(mode, "AURA::MediaWifiLock");
            wifiLock.setReferenceCounted(false);
        }

        mediaSession = new MediaSession(this, "AURA_MEDIA_SESSION");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                AuraAudioFocusPlugin.dispatchRemoteControl("play");
            }

            @Override
            public void onPause() {
                AuraAudioFocusPlugin.dispatchRemoteControl("pause");
            }

            @Override
            public void onSkipToNext() {
                AuraAudioFocusPlugin.dispatchRemoteControl("next");
            }

            @Override
            public void onSkipToPrevious() {
                AuraAudioFocusPlugin.dispatchRemoteControl("prev");
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_TOGGLE_PLAY.equals(action)) {
                AuraAudioFocusPlugin.dispatchRemoteControl("toggle");
                return START_STICKY;
            } else if (ACTION_PREV.equals(action)) {
                AuraAudioFocusPlugin.dispatchRemoteControl("prev");
                return START_STICKY;
            } else if (ACTION_NEXT.equals(action)) {
                AuraAudioFocusPlugin.dispatchRemoteControl("next");
                return START_STICKY;
            } else if (ACTION_STOP.equals(action)) {
                isServicePlaying = false;
                releaseLocks();
                if (mediaSession != null) {
                    mediaSession.setActive(false);
                }
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
                return START_NOT_STICKY;
            }

            if (intent.hasExtra(EXTRA_TITLE)) {
                currentTitle = intent.getStringExtra(EXTRA_TITLE);
            }
            if (intent.hasExtra(EXTRA_ARTIST)) {
                currentArtist = intent.getStringExtra(EXTRA_ARTIST);
            }
            currentPlaying = intent.getBooleanExtra(EXTRA_PLAYING, currentPlaying);
        }

        isServicePlaying = currentPlaying;

        if (currentPlaying) {
            acquireLocks();
        } else {
            releaseLocks();
        }

        updateMediaSessionState();

        Notification notification = buildNotification();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            );
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        return START_STICKY;
    }

    private void updateMediaSessionState() {
        if (mediaSession == null) return;
        mediaSession.setActive(true);

        MediaMetadata metadata = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle != null ? currentTitle : "AURA Music")
            .putString(MediaMetadata.METADATA_KEY_ARTIST, currentArtist != null ? currentArtist : "AURA")
            .putString(MediaMetadata.METADATA_KEY_ALBUM, "AURA Streaming")
            .build();
        mediaSession.setMetadata(metadata);

        long actions = PlaybackState.ACTION_PLAY
            | PlaybackState.ACTION_PAUSE
            | PlaybackState.ACTION_PLAY_PAUSE
            | PlaybackState.ACTION_SKIP_TO_NEXT
            | PlaybackState.ACTION_SKIP_TO_PREVIOUS;

        PlaybackState state = new PlaybackState.Builder()
            .setActions(actions)
            .setState(
                currentPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                PlaybackState.PLAYBACK_POSITION_UNKNOWN,
                currentPlaying ? 1.0f : 0.0f
            )
            .build();
        mediaSession.setPlaybackState(state);
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent prevIntent = new Intent(this, AuraMediaService.class);
        prevIntent.setAction(ACTION_PREV);
        PendingIntent prevPending = PendingIntent.getService(
            this,
            3,
            prevIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent toggleIntent = new Intent(this, AuraMediaService.class);
        toggleIntent.setAction(ACTION_TOGGLE_PLAY);
        PendingIntent togglePending = PendingIntent.getService(
            this,
            1,
            toggleIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent nextIntent = new Intent(this, AuraMediaService.class);
        nextIntent.setAction(ACTION_NEXT);
        PendingIntent nextPending = PendingIntent.getService(
            this,
            2,
            nextIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID)
            : new Notification.Builder(this);

        builder
            .setContentTitle(currentTitle != null ? currentTitle : "AURA Music")
            .setContentText(currentArtist != null ? currentArtist : "Playing")
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentIntent(contentIntent)
            .setOngoing(currentPlaying)
            .setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(android.R.drawable.ic_media_previous, "Previous", prevPending)
            .addAction(
                currentPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                currentPlaying ? "Pause" : "Play",
                togglePending
            )
            .addAction(android.R.drawable.ic_media_next, "Next", nextPending);

        if (mediaSession != null) {
            Notification.MediaStyle style = new Notification.MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2);
            builder.setStyle(style);
        }

        return builder.build();
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "AURA Playback",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Background music playback controls for AURA");
            channel.setShowBadge(false);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private void acquireLocks() {
        try {
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire(6 * 60 * 60 * 1000L);
            }
            if (wifiLock != null && !wifiLock.isHeld()) {
                wifiLock.acquire();
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseLocks() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
            if (wifiLock != null && wifiLock.isHeld()) {
                wifiLock.release();
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onDestroy() {
        isServicePlaying = false;
        releaseLocks();
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
