import {
  KeyboardAvoidingView,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
// import React, { useState } from 'react';
import React, {useEffect, useRef, useState} from 'react';
import Voice, {
  SpeechErrorEvent,
  SpeechResultsEvent,
} from '@react-native-voice/voice';

import {Mic, Square} from 'lucide-react-native';
import { scale } from '../../../utils/scale';

import {
  Colors,
  FontSize,
  FontWeight,
  Spacing,
} from '../../../constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BackHeader from '../../../components/backHeader/BackHeader';
import { Chip, Input } from '../../../components/input/Input';
import CustomButton from '../../../components/customButton/CustomButton';
import { ColorConstants } from '../../../constants/colorConstants';
import { Fontconstants } from '../../../constants/fontConstants';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../types';
import { registerPatient,registerPatientByVoice} from '../../../network/api';
import { showToast } from '../../../utils/toast';
import axios from 'axios';
import { sessionFromLogin } from '../../../types/auth';
import { completeLogin } from '../../../store/authSlice';
import { useAppDispatch } from '../../../store/hooks';
type SignupScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Signup'
>;

const Signup = () => {
  const navigation = useNavigation<SignupScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const [isListening, setIsListening] = useState(false);
  const [speechText, setSpeechText] = useState('');
  const [isSendingSpeech, setIsSendingSpeech] = useState(false);

  const speechTextRef = useRef('');
  const isStoppingRef = useRef(false);
  const speechSubmittedRef = useRef(false);

  const [form, setForm] = useState({
    // name: '',
    firstName: '',
    lastName: '',
    dob: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    mobile: '',
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  //   const [error, setError] = useState('');
  const update = (key: string, value: string) =>
    setForm(prev => ({ ...prev, [key]: value }));







// First effect: Handle voice recognition events
useEffect(() => {
  Voice.onSpeechResults = (event: SpeechResultsEvent) => {
    const text = event.value?.[0] || '';

    if (text) {
      speechTextRef.current = text;
      setSpeechText(text);

      console.log('Recognized Speech:', text);
    }
  };

  Voice.onSpeechError = (error: SpeechErrorEvent) => {
    console.log('Speech recognition error:', error);

    setIsListening(false);

    if (!isStoppingRef.current) {
      showToast('Speech recognition failed', 'error');
    }
  };

  Voice.onSpeechEnd = () => {
    console.log('Microphone stopped automatically');
    setIsListening(false);
  };

  return () => {
    Voice.destroy()
      .then(() => Voice.removeAllListeners())
      .catch(console.log);
  };
}, []);

// Second effect: Send recognized speech automatically
useEffect(() => {
  if (
    isListening ||
    !speechText.trim() ||
    speechSubmittedRef.current ||
    isSendingSpeech
  ) {
    return;
  }

  speechSubmittedRef.current = true;

  const submitSpeech = async () => {
    console.log('Automatically sending speech:', speechText);

    const response = await sendSpeechToAPI(speechText.trim());

    if (!response) {
      speechSubmittedRef.current = false;
    }
  };

  submitSpeech();
}, [isListening, speechText, isSendingSpeech]);


const startListening = async () => {
  try {
    if (Platform.OS === 'android') {
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );

      console.log('Has microphone permission:', hasPermission);

      if (!hasPermission) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Microphone Permission',
            message: 'Allow microphone access for speech recognition.',
            buttonPositive: 'Allow',
            buttonNegative: 'Cancel',
          },
        );

        console.log('Permission result:', result);

        if (result !== PermissionsAndroid.RESULTS.GRANTED) {
          showToast(
            result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
              ? 'Enable microphone permission from app settings'
              : 'Microphone permission denied',
            'error',
          );
          return;
        }
      }
    }

    if (!(await Voice.isAvailable())) {
      showToast(
        'Speech recognition is unavailable. Enable a speech recognition service in device settings.',
        'error',
      );
      return;
    }

speechTextRef.current = '';
setSpeechText('');
isStoppingRef.current = false;
speechSubmittedRef.current = false;
    

    await Voice.start('en-IN', {REQUEST_PERMISSIONS_AUTO: false});

    setIsListening(true);

    console.log('Microphone started successfully');
  } catch (error) {
    console.log('Speech recognition start error:', error);
    setIsListening(false);
    showToast(
      error instanceof Error
        ? error.message
        : 'Unable to start speech recognition',
      'error',
    );
  }
};

const stopListening = async () => {
  try {
    isStoppingRef.current = true;

    await Voice.stop();
    setIsListening(false);

    const finalText = speechTextRef.current.trim();

    console.log('Final Speech Text:', finalText);

    if (!finalText) {
      showToast('No speech detected', 'error');
      return;
    }

    const response = await sendSpeechToAPI(finalText);

    if (!response) {
      return;
    }

    console.log(
      'AI Patient Registration Response:',
      JSON.stringify(response, null, 2),
    );

    // Next: populate registration fields using response data.
  } catch (error) {
    console.log('Stop listening error:', error);
  } finally {
    isStoppingRef.current = false;
  }
};

  const handleNext = () => {
    const mobileNumber = form.mobile.replace(/\D/g, '');

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.dob.trim() ||
      !form.mobile.trim() ||
      !form.email.trim() ||
      !form.password.trim()
    ) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    if (mobileNumber.length !== 10) {
      showToast('Please enter a valid 10-digit mobile number', 'error');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(form.email.trim())) {
      showToast('Please enter a valid email address', 'error');
      return;
    }

    if (form.password.length < 6) {
      showToast('Password must contain at least 6 characters', 'error');
      return;
    }

    handleSubmit();
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const patientData = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.mobile.trim(),
        email: form.email.trim(),
        gender: form.gender,
        dob: form.dob.trim(),
        password: form.password,
      };

      const response = await registerPatient(patientData);
      console.log('registerPatient res', response);

      if (!response.success) {
        showToast(response.message || 'Patient registration failed', 'error');
        return;
      }

      const session = sessionFromLogin(response);
      await dispatch(completeLogin(session)).unwrap();

      showToast(
        response.message || 'Patient registered successfully',
        'success',
      );

      // navigation.navigate('Otp');
    } catch (error: any) {
      // console.log('Full registration error:', error);
      showToast(error.response?.data?.message, 'error');
    } finally {
      setLoading(false);
    }
  };

const formatDOB = (dob: string) => {
  if (!dob) return '';

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return dob;
  }

  // Convert DD/MM/YYYY to YYYY-MM-DD
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dob)) {
    const [day, month, year] = dob.split('/');
    return `${year}-${month}-${day}`;
  }

  return '';
};

const sendSpeechToAPI = async (paragraph: string) => {
  try {
    setIsSendingSpeech(true);

    console.log('Sending Speech Paragraph:', paragraph);

    const response = await registerPatientByVoice(paragraph);

    console.log(
      'Voice Registration API Response:',
      JSON.stringify(response, null, 2),
    );

    if (response?.success === false) {
      showToast(
        response?.message || 'Failed to process voice details',
        'error',
      );
      return null;
    }

    // Extract patient details from API response
    const patient = response?.data ?? response;

    const genderValue = String(patient?.gender || '').toLowerCase();

    // Automatically fill registration form
    setForm(prev => ({
      ...prev,

      firstName: patient?.first_name || prev.firstName,

      lastName: patient?.last_name || prev.lastName,

      mobile: patient?.phone
        ? String(patient.phone)
        : prev.mobile,

      email: patient?.email || prev.email,

      gender:
        genderValue === 'male'
          ? 'Male'
          : genderValue === 'female'
            ? 'Female'
            : genderValue === 'other'
              ? 'Other'
              : prev.gender,

      dob: formatDOB(patient?.dob || '') || prev.dob,
    }));

    showToast('Patient details filled successfully', 'success');

    return response;
  } catch (error: any) {
    console.log(
      'Voice Registration API Error:',
      error?.response?.data || error?.message,
    );

    showToast(
      error?.response?.data?.message ||
        'Failed to process voice details',
      'error',
    );

    return null;
  } finally {
    setIsSendingSpeech(false);
  }
};

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
        },
      ]}
    >
      <BackHeader title="Patient Registration" />
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Basic Details</Text>
            <View style={styles.speechContainer}>
  <Text style={styles.speechTitle}>
    Voice Registration
  </Text>

  <Text style={styles.speechSubtitle}>
    Speak your details using the microphone
  </Text>

  <TouchableOpacity
    style={[
      styles.micButton,
      isListening && styles.micButtonActive,
    ]}
    onPress={
      isListening ? stopListening : startListening
    }
    disabled={isSendingSpeech || loading}
    activeOpacity={0.8}
  >
    {isListening ? (
      <Square
        size={24}
        color="#FFFFFF"
        fill="#FFFFFF"
      />
    ) : (
      <Mic size={28} color="#FFFFFF" />
    )}
  </TouchableOpacity>

  <Text style={styles.speechStatus}>
    {isSendingSpeech
      ? 'Sending speech...'
      : isListening
        ? 'Listening... Tap to stop'
        : 'Tap microphone to start'}
  </Text>

  {speechText ? (
    <View style={styles.transcriptBox}>
      <Text style={styles.transcriptLabel}>
        Recognized Speech
      </Text>

      <Text style={styles.transcriptText}>
        {speechText}
      </Text>
    </View>
  ) : null}
</View>
            <Input
              label="First Name *"
              value={form.firstName}
              onChangeText={v => update('firstName', v)}
              placeholder="Enter first name"
            />
            <Input
              label="Last Name *"
              value={form.lastName}
              onChangeText={v => update('lastName', v)}
              placeholder="Enter last name"
            />
            <Input
              label="Date of Birth *"
              value={form.dob}
              onChangeText={v => update('dob', v)}
              placeholder="YYYY-MM-DD"
            />
            <Text style={styles.label}>Gender</Text>
            <View style={styles.chipRow}>
              {(['Male', 'Female', 'Other'] as const).map(g => (
                <Chip
                  key={g}
                  label={g}
                  selected={form.gender === g}
                  onPress={() => update('gender', g)}
                />
              ))}
            </View>
            <Input
              label="Mobile Number *"
              value={form.mobile}
              onChangeText={v => update('mobile', v)}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
            />
            <Input
              label="Email"
              value={form.email}
              onChangeText={v => update('email', v)}
              placeholder="you@example.com"
              keyboardType="email-address"
            />
            <Input
              label="Password *"
              value={form.password}
              onChangeText={value => update('password', value)}
              placeholder="Enter your password"
              secureTextEntry
            />
          </View>
          <CustomButton
            // disable={false}
            // title="Continue"
            disable={loading}
            title={loading ? 'Registering...' : 'Continue'}
            topHeight={30}
            bgColor={ColorConstants.BTNCOLOR}
            fontsize={14}
            fontfamily={Fontconstants.SEMIBOLD}
            bordRadius={scale(12)}
            onPress={handleNext}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default Signup;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: scale(24),
    backgroundColor: Colors.neutral[50],
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  stepTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[900],
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[700],
    marginBottom: Spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: Spacing.md,
  },
  scroll: {
    paddingBottom: Spacing.xxxl,
  },
  stepContent: { paddingTop: Spacing.md },
  speechContainer: {
  backgroundColor: '#FFFFFF',
  borderRadius: scale(14),
  padding: scale(18),
  marginBottom: Spacing.md,
  alignItems: 'center',
  borderWidth: 1,
  borderColor: '#E2E8F0',
},

speechTitle: {
  fontSize: scale(16),
  fontWeight: '700',
  color: '#0F172A',
},

speechSubtitle: {
  fontSize: scale(12),
  color: '#64748B',
  textAlign: 'center',
  marginTop: scale(5),
  marginBottom: scale(16),
},

micButton: {
  width: scale(60),
  height: scale(60),
  borderRadius: scale(30),
  backgroundColor: '#2563EB',
  alignItems: 'center',
  justifyContent: 'center',
},

micButtonActive: {
  backgroundColor: '#DC2626',
},

speechStatus: {
  fontSize: scale(12),
  fontWeight: '500',
  color: '#475569',
  marginTop: scale(12),
},

transcriptBox: {
  width: '100%',
  backgroundColor: '#F8FAFC',
  borderRadius: scale(10),
  padding: scale(12),
  marginTop: scale(14),
},

transcriptLabel: {
  fontSize: scale(12),
  fontWeight: '600',
  color: '#475569',
  marginBottom: scale(6),
},

transcriptText: {
  fontSize: scale(13),
  color: '#0F172A',
  lineHeight: scale(20),
},
});
