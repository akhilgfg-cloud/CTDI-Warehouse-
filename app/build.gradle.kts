plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.ctdi.warehouse"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.ctdi.warehouse"
        minSdk = 26
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    // One fixed key, so every new APK installs over the previous one (sideloading only).
    signingConfigs {
        create("sideload") {
            storeFile = file("ctdi-release.jks")
            storePassword = "ctdiwarehouse"
            keyAlias = "ctdi"
            keyPassword = "ctdiwarehouse"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("sideload")
        }
        debug {
            signingConfig = signingConfigs.getByName("sideload")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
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
}
