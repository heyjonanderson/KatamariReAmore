#!/bin/bash
# Starts the APK on an emulator without any game data: the import screen has to show up, a tap has to open the file picker, and coming back must not crash. Pictures go to $1
O=$1; APK=$2; S="$ANDROID_HOME"; export PATH="$S/platform-tools:$S/emulator:$S/cmdline-tools/latest/bin:$PATH"; mkdir -p "$O"; export ANDROID_AVD_HOME="$HOME/avd"; mkdir -p "$ANDROID_AVD_HOME"   # the two tools look in different places without this
IMG="system-images;android-34;default;x86_64"; yes | sdkmanager --install "$IMG" emulator platform-tools > /dev/null; echo no | avdmanager create avd -f -n t -k "$IMG" -d pixel_6 > /dev/null
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 > "$O/emulator.txt" 2>&1 &
timeout 240 adb wait-for-device || { tail -30 "$O/emulator.txt"; exit 1; }; for i in $(seq 1 90); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done; sleep 8
P=com.heyjonanderson.reamore; adb shell settings put secure immersive_mode_confirmations confirmed; adb install -r "$APK" || exit 1; adb logcat -c; adb shell am start -W -n $P/org.libsdl.app.SDLActivity; sleep 10
shot() { adb exec-out screencap -p > "$O/$1.png"; ls -la "$O/$1.png"; }
# the middle of the field for the file, upright or sideways: the screen is 480 x 320 units, as large as fits, and the field is 10 units above the middle
field() { adb exec-out screencap -p | python3 -c 'import struct, sys; w, h = struct.unpack(">II", sys.stdin.buffer.read(24)[16:24]); print(w // 2, int(h / 2 - 10 * min(w / 480, h / 320)))'; }
shot 1_import; adb shell input tap $(field); sleep 5; shot 2_picker; adb shell dumpsys activity activities | grep -m2 -iE "topResumed|mResumed"; adb shell input keyevent BACK; sleep 4; shot 3_back; adb shell input keyevent HOME; sleep 3; adb shell am start -n $P/org.libsdl.app.SDLActivity; sleep 5; shot 4_again
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 5; shot 5_turned
adb logcat -d > "$O/logcat.txt"; grep -E "SDL|FATAL|AndroidRuntime|DEBUG  *:|libmain|GLES" "$O/logcat.txt" | tail -40; PID=$(adb shell pidof $P | tr -d '\r'); echo "pid $PID"; adb emu kill; [ -n "$PID" ] && ! grep -q "FATAL EXCEPTION\|Fatal signal" "$O/logcat.txt"
