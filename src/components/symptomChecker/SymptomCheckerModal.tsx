import React, {useEffect, useState} from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import {
  BrainCircuit,
  X,
  HeartPulse,
  FlaskConical,
  ScanLine,
  Sparkles,
  Info,
} from 'lucide-react-native';

type Props = {
  visible: boolean;
  patientName: string;
  onClose: () => void;
  onAnalyze: (symptoms: string) => Promise<string>;
};

const DATA_SOURCES = [
  {
    label: 'Patient Vitals',
    icon: HeartPulse,
    color: '#DC2626',
    background: '#FEE2E2',
  },
  {
    label: 'Lab Reports',
    icon: FlaskConical,
    color: '#0284C7',
    background: '#E0F2FE',
  },
  {
    label: 'Radiology Reports',
    icon: ScanLine,
    color: '#0D9488',
    background: '#CCFBF1',
  },
];

export default function SymptomCheckerModal({
  visible,
  patientName,
  onClose,
  onAnalyze,
}: Props) {
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) {
      setSymptoms('');
      setResult('');
      setError('');
    }
  }, [visible]);

  const handleAnalyze = async () => {
    if (loading) return;

    setLoading(true);
    setResult('');
    setError('');

    try {
      const response = await onAnalyze(symptoms.trim());
      setResult(response);
    } catch {
      setError(
        'Unable to analyze health data. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}>

      <View style={styles.overlay}>
        <View style={styles.modalContainer}>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <BrainCircuit size={26} color="#7C3AED" />
            </View>

            <View style={styles.headerInfo}>
              <Text style={styles.title}>
                AI Symptom Checker
              </Text>

              <Text style={styles.subtitle}>
                AI-powered health analysis
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              disabled={loading}
              accessibilityLabel="Close symptom checker">
              <X size={22} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">

            {/* Patient Information */}
            <View style={styles.patientCard}>
              <Text style={styles.patientLabel}>
                Analyzing health data for
              </Text>

              <Text style={styles.patientName}>
                {patientName}
              </Text>
            </View>

            {/* Data Sources */}
            <Text style={styles.sectionTitle}>
              Health Data Sources
            </Text>

            {DATA_SOURCES.map(item => {
              const Icon = item.icon;

              return (
                <View
                  key={item.label}
                  style={styles.sourceRow}>

                  <View
                    style={[
                      styles.sourceIcon,
                      {backgroundColor: item.background},
                    ]}>
                    <Icon size={18} color={item.color} />
                  </View>

                  <Text style={styles.sourceLabel}>
                    {item.label}
                  </Text>
                </View>
              );
            })}

            {/* Symptoms Input */}
            <Text style={styles.sectionTitle}>
              Describe Your Symptoms
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Describe symptoms, duration and severity..."
              placeholderTextColor="#94A3B8"
              multiline
              editable={!loading}
              textAlignVertical="top"
              value={symptoms}
              onChangeText={setSymptoms}
            />

            <Text style={styles.helperText}>
              Your available health records and entered
              symptoms will be sent to the health analysis
              service when you continue.
            </Text>

            {/* Analyze Button */}
            <TouchableOpacity
              style={[
                styles.analyzeButton,
                loading && {opacity: 0.7},
              ]}
              disabled={loading}
              onPress={handleAnalyze}>

              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Sparkles size={19} color="#fff" />
              )}

              <Text style={styles.buttonText}>
                {loading
                  ? 'Analyzing Health Data...'
                  : 'Analyze Health Data'}
              </Text>
            </TouchableOpacity>

            {/* Error */}
            {!!error && (
              <Text style={styles.errorText}>
                {error}
              </Text>
            )}

            {/* AI Response */}
            {!!result && (
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <Sparkles size={20} color="#7C3AED" />

                  <Text style={styles.resultTitle}>
                    AI Analysis Result
                  </Text>
                </View>

                <Text
                  selectable
                  style={styles.resultText}>
                  {result}
                </Text>
              </View>
            )}

            {/* Disclaimer */}
            <View style={styles.disclaimer}>
              <Info size={18} color="#64748B" />

              <Text style={styles.disclaimerText}>
                AI-generated guidance is not a medical
                diagnosis. Consult a qualified doctor.
                For severe or emergency symptoms, seek
                immediate medical care instead of waiting
                for AI analysis.
              </Text>
            </View>

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 18,
  },

  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    maxHeight: '85%',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },

  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerInfo: {
    flex: 1,
  },

  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },

  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },

  patientCard: {
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },

  patientLabel: {
    fontSize: 12,
    color: '#64748B',
  },

  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 4,
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 10,
    marginTop: 8,
  },

  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },

  sourceIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sourceLabel: {
    flex: 1,
    fontSize: 14,
    color: '#334155',
  },

  input: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#0F172A',
  },

  helperText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 6,
  },

  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
    marginTop: 18,
  },

  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  resultCard: {
    backgroundColor: '#F5F3FF',
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },

  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },

  resultTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6D28D9',
  },

  resultText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 22,
  },

  errorText: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 12,
  },

  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 16,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
  },

  disclaimerText: {
    flex: 1,
    fontSize: 11,
    color: '#64748B',
    lineHeight: 17,
  },
});