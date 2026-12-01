plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.ctdi.warehouse"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.ctdi.warehouse"
        minSdk = 26
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    // Signing key comes from the build machine (never stored in this public repo).
    // If the SIGNING_KEYSTORE_B64 secret is set on GitHub, every APK has the same key and installs over the old one.
    val ksPath = System.getenv("CTDI_KEYSTORE")
    signingConfigs {
        if (ksPath != null) {
            create("sideload") {
                storeFile = file(ksPath)
                storePassword = System.getenv("CTDI_KEYSTORE_PASSWORD")
                keyAlias = "ctdi"
                keyPassword = System.getenv("CTDI_KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (ksPath != null) signingConfigs.getByName("sideload") else signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    androidResources {
        // keep the web app's files exactly as written
        noCompress += listOf("woff2", "html", "js", "css")
    }
}

dependencies {
    val camerax = "1.4.1"
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.camera:camera-core:$camerax")
    implementation("androidx.camera:camera-camera2:$camerax")
    implementation("androidx.camera:camera-lifecycle:$camerax")
    implementation("androidx.camera:camera-view:$camerax")
    // On-device text reader (Latin script). The model is bundled in the APK: no download, works offline.
    implementation("com.google.mlkit:text-recognition:16.0.1")
    implementation("androidx.exifinterface:exifinterface:1.3.7")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    // on-device Gemini Nano (Pixel 9/10 and other supported phones): reads names from the label photo
    implementation("com.google.mlkit:genai-prompt:1.0.0-beta5")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}
