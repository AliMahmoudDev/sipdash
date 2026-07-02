import org.gradle.api.GradleException

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

fun envOrProp(name: String) = providers.gradleProperty(name).orElse(providers.environmentVariable(name))

val releaseKeystorePath = envOrProp("SIPDASH_RELEASE_KEYSTORE_PATH").orNull
val releaseKeystorePassword = envOrProp("ANDROID_KEYSTORE_PASSWORD").orNull
val releaseKeyAlias = envOrProp("ANDROID_KEY_ALIAS").orNull
val releaseKeyPassword = envOrProp("ANDROID_KEY_PASSWORD").orNull
val configuredWebUrl = envOrProp("SIPDASH_WEB_URL").orNull ?: "https://example.invalid"
val releaseSigningReady = listOf(
    releaseKeystorePath,
    releaseKeystorePassword,
    releaseKeyAlias,
    releaseKeyPassword,
).all { !it.isNullOrBlank() }

android {
    namespace = "com.sipdash.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.sipdash.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        buildConfigField(
            "String",
            "SIPDASH_WEB_URL",
            "\"${configuredWebUrl.replace("\"", "\\\"")}\"",
        )
    }

    signingConfigs {
        if (releaseSigningReady) {
            create("release") {
                storeFile = file(requireNotNull(releaseKeystorePath))
                storePassword = releaseKeystorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword
            }
        }
    }

    buildTypes {
        getByName("debug") {
            buildConfigField(
                "String",
                "SIPDASH_WEB_URL",
                "\"${configuredWebUrl.replace("\"", "\\\"")}\"",
            )
        }
        getByName("release") {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            if (releaseSigningReady) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        buildConfig = true
    }
}

gradle.taskGraph.whenReady {
    val buildingRelease = allTasks.any { task ->
        task.name.contains("release", ignoreCase = true)
    }

    if (buildingRelease) {
        val missing = mutableListOf<String>()

        if (configuredWebUrl == "https://example.invalid") {
            missing += "SIPDASH_WEB_URL"
        }
        if (releaseKeystorePath.isNullOrBlank()) {
            missing += "SIPDASH_RELEASE_KEYSTORE_PATH"
        }
        if (releaseKeystorePassword.isNullOrBlank()) {
            missing += "ANDROID_KEYSTORE_PASSWORD"
        }
        if (releaseKeyAlias.isNullOrBlank()) {
            missing += "ANDROID_KEY_ALIAS"
        }
        if (releaseKeyPassword.isNullOrBlank()) {
            missing += "ANDROID_KEY_PASSWORD"
        }

        if (missing.isNotEmpty()) {
            throw GradleException(
                "Missing Android release configuration: ${missing.joinToString(", ")}",
            )
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
