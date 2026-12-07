import JSZip from 'jszip';
import { BackupPayload } from '../types/keyboard';

export async function exportAndroidImeProjectZip(payload: BackupPayload): Promise<Blob> {
  const zip = new JSZip();
  const root = zip.folder('BornomalaAndroidIME')!;

  root.file(
    'settings.gradle.kts',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "BornomalaIME"
include(":app")
`
  );

  root.file(
    'build.gradle.kts',
    `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`
  );

  root.file(
    '.github/workflows/build-apk.yml',
    `name: Build Bornomala Debug APK
on:
  push:
    branches: [ main ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
      - uses: gradle/actions/setup-gradle@v3
      - name: Build Debug APK
        run: gradle assembleDebug
      - uses: actions/upload-artifact@v4
        with:
          name: bornomala-keyboard-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
`
  );

  const app = root.folder('app')!;
  app.file(
    'build.gradle.kts',
    `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.bornomala.keyboard"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.bornomala.keyboard"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
}
`
  );

  const main = app.folder('src/main')!;
  main.file(
    'AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />

    <application
        android:allowBackup="true"
        android:label="Bornomala Keyboard"
        android:theme="@style/Theme.Material3.DayNight.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".BornomalaIMEService"
            android:label="Bornomala Bangla Keyboard"
            android:permission="android.permission.BIND_INPUT_METHOD"
            android:exported="true">
            <intent-filter>
                <action android:name="android.view.InputMethod" />
            </intent-filter>
            <meta-data
                android:name="android.view.im"
                android:resource="@xml/method" />
        </service>
    </application>
</manifest>
`
  );

  main.file(
    'res/xml/method.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<input-method xmlns:android="http://schemas.android.com/apk/res/android"
    android:settingsActivity="com.bornomala.keyboard.MainActivity">
    <subtype
        android:label="Bangla (Bornomala)"
        android:imeSubtypeLocale="bn_BD"
        android:imeSubtypeMode="keyboard" />
    <subtype
        android:label="English (US)"
        android:imeSubtypeLocale="en_US"
        android:imeSubtypeMode="keyboard" />
</input-method>
`
  );

  const javaDir = main.folder('java/com/bornomala/keyboard')!;

  javaDir.file(
    'PhoneticEngine.kt',
    `package com.bornomala.keyboard

import org.json.JSONArray

data class PhoneticRuleEntry(
    val pattern: String,
    val output: String,
    val karOutput: String,
    val category: String,
    val priority: Int,
    val enabled: Boolean
)

class PhoneticEngine(rulesJson: JSONArray) {
    private val rules: List<PhoneticRuleEntry>

    init {
        val list = mutableListOf<PhoneticRuleEntry>()
        for (i in 0 until rulesJson.length()) {
            val obj = rulesJson.getJSONObject(i)
            list.add(
                PhoneticRuleEntry(
                    pattern = obj.optString("pattern"),
                    output = obj.optString("output"),
                    karOutput = obj.optString("karOutput", ""),
                    category = obj.optString("category", "consonant"),
                    priority = obj.optInt("priority", 10),
                    enabled = obj.optBoolean("enabled", true)
                )
            )
        }
        rules = list.filter { it.enabled && it.pattern.isNotEmpty() }
            .sortedWith(compareByDescending<PhoneticRuleEntry> { it.pattern.length }.thenByDescending { it.priority })
    }

    fun convert(input: String): String {
        if (input.isEmpty()) return ""
        val sb = StringBuilder()
        var idx = 0
        var prevConsonant = false

        while (idx < input.length) {
            val rem = input.substring(idx)
            if (rem.startsWith(",,")) {
                sb.append('\u09CD')
                idx += 2
                prevConsonant = false
                continue
            }
            val matched = rules.firstOrNull { it.category != "shortcut" && rem.startsWith(it.pattern) }
            if (matched == null) {
                sb.append(input[idx])
                idx += 1
                prevConsonant = false
                continue
            }
            if (matched.category == "vowel") {
                if (prevConsonant) {
                    if (matched.pattern != "o") {
                        sb.append(matched.karOutput.ifEmpty { matched.output })
                    }
                } else {
                    sb.append(matched.output)
                }
                prevConsonant = false
            } else {
                sb.append(matched.output)
                prevConsonant = matched.category == "consonant" || matched.category == "juktakshar"
            }
            idx += matched.pattern.length
        }
        return sb.toString()
    }
}
`
  );

  javaDir.file(
    'BornomalaIMEService.kt',
    `package com.bornomala.keyboard

import android.content.Context
import android.graphics.Color
import android.inputmethodservice.InputMethodService
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import org.json.JSONObject

class BornomalaIMEService : InputMethodService() {
    private var config: JSONObject? = null
    private var phoneticEngine: PhoneticEngine? = null
    private val composingBuffer = StringBuilder()
    private var currentMode = "bangla"
    private var lastTapKeyId = ""
    private var lastTapTime = 0L
    private var tapCount = 0

    override fun onCreate() {
        super.onCreate()
        val jsonText = assets.open("bornomala_config.json").bufferedReader().use { it.readText() }
        config = JSONObject(jsonText)
        config?.optJSONArray("phoneticRules")?.let {
            phoneticEngine = PhoneticEngine(it)
        }
    }

    override fun onCreateInputView(): View {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(12, 16, 12, 16)
            setBackgroundColor(Color.parseColor("#0F172A"))
        }

        val activeId = config?.optString("activeLayoutId") ?: ""
        val layouts = config?.optJSONArray("layouts")
        var selectedLayout: JSONObject? = null
        if (layouts != null) {
            for (i in 0 until layouts.length()) {
                val item = layouts.getJSONObject(i)
                if (item.optString("id") == activeId) {
                    selectedLayout = item
                    break
                }
            }
            if (selectedLayout == null && layouts.length() > 0) {
                selectedLayout = layouts.getJSONObject(0)
            }
        }

        val rows = selectedLayout
            ?.optJSONObject("rowsByMode")
            ?.optJSONArray(currentMode) ?: return root

        for (r in 0 until rows.length()) {
            val rowObj = rows.getJSONObject(r)
            val keys = rowObj.optJSONArray("keys") ?: continue
            val rowLayout = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    126
                ).apply { setMargins(0, 4, 0, 4) }
            }

            for (k in 0 until keys.length()) {
                val keyObj = keys.getJSONObject(k)
                val weight = keyObj.optDouble("widthWeight", 1.0).toFloat()
                val label = keyObj.optString("label")
                val actionType = keyObj.optString("actionType", "char")
                val bgHex = keyObj.optString("bgColor", "").ifEmpty {
                    if (keyObj.optBoolean("isSpecial", false)) "#1E293B" else "#334155"
                }

                val btn = Button(this).apply {
                    text = label
                    isAllCaps = false
                    setTextColor(Color.WHITE)
                    setBackgroundColor(Color.parseColor(bgHex))
                    gravity = Gravity.CENTER
                    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, weight).apply {
                        setMargins(4, 2, 4, 2)
                    }
                    setOnClickListener { handleKeyTap(keyObj, actionType) }
                }
                rowLayout.addView(btn)
            }
            root.addView(rowLayout)
        }
        return root
    }

    private fun handleKeyTap(keyObj: JSONObject, actionType: String) {
        val ic = currentInputConnection ?: return
        val vibrator = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator?.vibrate(VibrationEffect.createOneShot(18, VibrationEffect.DEFAULT_AMPLITUDE))
        }

        when (actionType) {
            "backspace" -> {
                if (composingBuffer.isNotEmpty()) {
                    composingBuffer.deleteCharAt(composingBuffer.length - 1)
                    ic.setComposingText(phoneticEngine?.convert(composingBuffer.toString()) ?: "", 1)
                } else {
                    ic.deleteSurroundingText(1, 0)
                }
            }
            "enter" -> {
                ic.finishComposingText()
                composingBuffer.clear()
                ic.commitText("\\n", 1)
            }
            "space" -> {
                ic.finishComposingText()
                composingBuffer.clear()
                ic.commitText(" ", 1)
            }
            "switch_mode" -> {
                currentMode = keyObj.optString("output", "english")
                setInputView(onCreateInputView())
            }
            else -> {
                val now = System.currentTimeMillis()
                val keyId = keyObj.optString("id")
                if (keyId == lastTapKeyId && now - lastTapTime < 360) {
                    tapCount += 1
                } else {
                    tapCount = 1
                }
                lastTapKeyId = keyId
                lastTapTime = now

                val out = when {
                    tapCount == 2 && keyObj.optString("doubleTapOutput").isNotEmpty() -> {
                        ic.deleteSurroundingText(1, 0)
                        keyObj.optString("doubleTapOutput")
                    }
                    tapCount >= 3 && keyObj.optString("tripleTapOutput").isNotEmpty() -> {
                        ic.deleteSurroundingText(1, 0)
                        keyObj.optString("tripleTapOutput")
                    }
                    else -> keyObj.optString("output")
                }

                if (currentMode == "bangla" && out.all { it in 'a'..'z' || it in 'A'..'Z' }) {
                    composingBuffer.append(out)
                    ic.setComposingText(phoneticEngine?.convert(composingBuffer.toString()) ?: out, 1)
                } else {
                    ic.finishComposingText()
                    composingBuffer.clear()
                    ic.commitText(out, 1)
                }
            }
        }
    }
}
`
  );

  javaDir.file(
    'MainActivity.kt',
    `package com.bornomala.keyboard

import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 72, 48, 48)
        }
        val title = TextView(this).apply {
            text = "Bornomala Customizable Bangla Keyboard"
            textSize = 22f
        }
        val enableBtn = Button(this).apply {
            text = "1. Enable Bornomala in System Settings"
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_INPUT_METHOD_SETTINGS))
            }
        }
        val selectBtn = Button(this).apply {
            text = "2. Select Bornomala as Active Keyboard"
            setOnClickListener {
                val imm = getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager
                imm.showInputMethodPicker()
            }
        }
        layout.addView(title)
        layout.addView(enableBtn)
        layout.addView(selectBtn)
        setContentView(layout)
    }
}
`
  );

  main.file('assets/bornomala_config.json', JSON.stringify(payload, null, 2));

  root.file(
    'README.md',
    `# Bornomala Customizable Bangla Keyboard (Android IME)

This Android Studio Kotlin project includes your exact exported layouts, Avro phonetic rules, multi-tap key actions, themes, and sound settings inside \`app/src/main/assets/bornomala_config.json\`.

## Building an Installable APK

1. Open this folder in **Android Studio** and click **Build > Build Bundle(s) / APK(s) > Build APK(s)**, OR run:
   \`\`\`bash
   ./gradlew assembleDebug
   \`\`\`
2. Or push this folder to GitHub — the included \`.github/workflows/build-apk.yml\` workflow automatically compiles \`app-debug.apk\` as a downloadable artifact.
3. Transfer \`app-debug.apk\` to your Android phone, install it, and follow the two setup buttons in the app to enable and select Bornomala Keyboard.
`
  );

  return zip.generateAsync({ type: 'blob' });
}
