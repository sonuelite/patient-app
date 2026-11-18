const fs = require('fs');
const path = require('path');

// Keep the legacy voice module compatible with the app's Android toolchain.
const androidDir = path.join(__dirname, '../node_modules/@react-native-voice/voice/android');
const buildFile = path.join(androidDir, 'build.gradle');
if (fs.existsSync(buildFile)) {
  let build = fs.readFileSync(buildFile, 'utf8');
  build = build.replace(/jcenter\(\)/g, 'mavenCentral()');
  if (!build.includes('namespace ')) {
    build = build.replace('android {', "android {\n    namespace 'com.wenkesj.voice'");
  }
  build = build.replace('minSdkVersion 15', 'minSdkVersion rootProject.ext.minSdkVersion');
  build = build.replace('getDefaultProguardFile(\'proguard-android.txt\')', "getDefaultProguardFile('proguard-android-optimize.txt')");
  build = build.replace('implementation "com.android.support:appcompat-v7:${supportVersion}"', "implementation 'androidx.appcompat:appcompat:1.7.0'");
  build = build.replace("implementation 'com.facebook.react:react-native:+'", "implementation 'com.facebook.react:react-android'");
  fs.writeFileSync(buildFile, build);
  const manifestFile = path.join(androidDir, 'src/main/AndroidManifest.xml');
  const manifest = fs.readFileSync(manifestFile, 'utf8');
  fs.writeFileSync(manifestFile, manifest.replace(/\s+package="com.wenkesj.voice"/, ''));

  // The legacy bridge stripped RCT prefixes; support both module names.
  for (const relativeFile of ['dist/index.js', 'src/index.ts']) {
    const file = path.join(androidDir, '..', relativeFile);
    const source = fs.readFileSync(file, 'utf8');
    const patched = relativeFile.endsWith('.js')
      ? source.replace('const Voice = react_native_1.NativeModules.Voice;', 'const Voice = react_native_1.NativeModules.Voice || react_native_1.NativeModules.RCTVoice;')
      : source.replace('const Voice = NativeModules.Voice as VoiceModule;', 'const Voice = (NativeModules.Voice || NativeModules.RCTVoice) as VoiceModule;');
    fs.writeFileSync(file, patched);
  }
}
