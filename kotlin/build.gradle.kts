import com.vanniktech.maven.publish.SonatypeHost

plugins {
    kotlin("jvm") version "2.2.0"
    id("com.vanniktech.maven.publish") version "0.31.0"
    signing
}

group = "io.github.xesam"
version = "0.1.0"

repositories {
    mavenCentral()
}

kotlin {
    jvmToolchain(17)
}

val vectorTest by tasks.registering(JavaExec::class) {
    group = LifecycleBasePlugin.VERIFICATION_GROUP
    description = "Runs the canonical vector suite."
    classpath = sourceSets["test"].runtimeClasspath
    mainClass.set("io.github.xesam.geo.CanonicalVectorsTestKt")
    workingDir = projectDir
}

val runGeoCli by tasks.registering(JavaExec::class) {
    group = "application"
    description = "Runs the Kotlin Geo batch CLI."
    classpath = sourceSets["main"].runtimeClasspath
    mainClass.set("io.github.xesam.geo.cli.BatchCliKt")
    workingDir = projectDir
    val requestFile = providers.gradleProperty("geoRequestFile")
    if (requestFile.isPresent) {
        args(requestFile.get())
    }
}

tasks.test {
    dependsOn(vectorTest)
    failOnNoDiscoveredTests = false
}

mavenPublishing {
    publishToMavenCentral(SonatypeHost.CENTRAL_PORTAL)
    signAllPublications()

    coordinates("io.github.xesam", "geo-point-kit", "0.1.0")

    pom {
        name = "GeoPoint"
        description = "Lightweight coordinate library for WGS84/GCJ02/BD09 transforms and distance calculation"
        url = "https://github.com/xesam/geo-point"
        licenses {
            license {
                name = "MIT License"
                url = "https://opensource.org/licenses/MIT"
            }
        }
        developers {
            developer {
                id = "xesam"
                name = "xesam"
                url = "https://github.com/xesam"
            }
        }
        scm {
            url = "https://github.com/xesam/geo-point"
            connection = "scm:git:git://github.com/xesam/geo-point.git"
            developerConnection = "scm:git:ssh://git@github.com/xesam/geo-point.git"
        }
    }
}
