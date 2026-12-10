import React, {useEffect, useState} from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import {
  X,
  HeartPulse,
  FlaskConical,
  ScanLine,
  Sparkles,
  Info,
} from 'lucide-react-native';
import type {SymptomAnalysis} from '../../network/api';
import {getErrorMessage} from '../../utils/apiError';
import {Colors, FontSize, FontWeight, Radius, Spacing} from '../../constants/theme';
import BrainMascot from './BrainMascot';

type Props = {
  visible: boolean;
  onClose: () => void;
  onAnalyze: () => Promise<SymptomAnalysis>;
};

const DATA_SOURCES = [
  {
    label: 'Patient Vitals',
    icon: HeartPulse,
    color: Colors.error[600],
    background: Colors.error[100],
  },
  {
    label: 'Lab Reports',
    icon: FlaskConical,
    color: Colors.primary[600],
    background: Colors.primary[100],
  },
  {
    label: 'Radiology Reports',
    icon: ScanLine,
    color: Colors.teal[600],
    background: Colors.teal[100],
  },
];

export default function SymptomCheckerModal({
  visible,
  onClose,
  onAnalyze,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SymptomAnalysis | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) {
      setResult(null);
      setError('');
    }
  }, [visible]);

  const handleAnalyze = async () => {
    if (loading) return;

    setLoading(true);
    setResult(null);
    setError('');

    try {
      const response = await onAnalyze();
      setResult(response);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to analyze health data. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
    }
  };

  const urgency = result?.urgency_level.toUpperCase() || '';
  const urgencyColor = urgency.includes('EMERGENCY') || urgency.includes('CRITICAL')
    ? Colors.error[700]
    : urgency.includes('URGENT') || urgency.includes('HIGH')
      ? Colors.warning[700]
      : Colors.neutral[700];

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
              <BrainMascot size={34} />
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
              <X size={22} color={Colors.neutral[500]} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">

            {!result && <>
            {!!error && (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {error}
              </Text>
            )}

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

            <Text style={styles.helperText}>
              Your available health records will be sent to the health analysis
              service when you continue.
            </Text>

            {/* Analyze Button */}
            <TouchableOpacity
              style={[
                styles.analyzeButton,
                loading && styles.buttonDisabled,
              ]}
              disabled={loading}
              onPress={handleAnalyze}>

              {loading ? (
                <ActivityIndicator color={Colors.neutral[0]} />
              ) : (
                <Sparkles size={19} color={Colors.neutral[0]} />
              )}

              <Text style={styles.buttonText}>
                {loading
                  ? 'Analyzing Health Data...'
                  : 'Analyze Health Data'}
              </Text>
            </TouchableOpacity>

            </>}

            {/* AI Response */}
            {!!result && (
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <Sparkles size={20} color={Colors.primary[600]} />

                  <Text style={styles.resultTitle}>
                    AI Analysis Result
                  </Text>
                </View>

                <Text style={styles.urgencyLabel}>Urgency level</Text>
                <Text style={[styles.urgencyValue, {color: urgencyColor}]}>{result.urgency_level}</Text>
                {!!result.headline && <Text style={styles.headline}>{result.headline}</Text>}
                <Text style={styles.resultSectionTitle}>Overall Summary</Text>
                <Text selectable style={styles.resultText}>{result.overall_summary}</Text>
                <Text style={styles.resultSectionTitle}>Recommendations</Text>
                {result.recommendations.length === 0 ? (
                  <Text style={styles.resultText}>No recommendations provided.</Text>
                ) : result.recommendations.map((item, index) => (
                  <View key={index} style={styles.recommendation}>
                    <Text style={styles.recommendationAction}>{item.action}</Text>
                    {!!item.timeframe && (
                      <Text style={styles.recommendationMeta}>
                        When: {item.timeframe}
                      </Text>
                    )}
                    {!!item.priority && !item.timeframe && (
                      <Text style={styles.recommendationMeta}>
                        Priority: {item.priority}
                      </Text>
                    )}
                    {!!item.reason && <Text style={styles.resultText}>{item.reason}</Text>}
                  </View>
                ))}
                <Text style={styles.resultSectionTitle}>Disclaimer</Text>
                <Text selectable style={styles.resultText}>{result.disclaimer}</Text>
                <TouchableOpacity
                  style={styles.analyzeButton}
                  onPress={() => setResult(null)}
                  accessibilityRole="button">
                  <Text style={styles.buttonText}>Back to health data</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Disclaimer */}
            <View style={styles.disclaimer}>
              <Info size={18} color={Colors.neutral[500]} />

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
    padding: Spacing.lg,
  },

  modalContainer: {
    backgroundColor: Colors.neutral[0],
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    maxHeight: '85%',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },

  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerInfo: {
    flex: 1,
  },

  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[900],
  },

  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.neutral[500],
    marginTop: 3,
  },

  sectionTitle: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[700],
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
    fontSize: FontSize.base,
    color: Colors.neutral[700],
  },

  helperText: {
    fontSize: FontSize.sm,
    color: Colors.neutral[500],
    marginTop: 6,
  },

  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary[600],
    borderRadius: Radius.md,
    paddingVertical: 14,
    gap: 8,
    marginTop: 18,
  },

  buttonText: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[0],
  },

  buttonDisabled: {opacity: 0.7},

  resultCard: {
    backgroundColor: Colors.primary[50],
    borderRadius: Radius.md,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: Colors.primary[100],
  },

  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },

  resultTitle: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
    color: Colors.primary[700],
  },

  resultText: {
    fontSize: FontSize.base,
    color: Colors.neutral[700],
    lineHeight: 22,
  },

  urgencyLabel: {fontSize: FontSize.sm, color: Colors.neutral[500], fontWeight: FontWeight.semibold},
  urgencyValue: {fontSize: FontSize.md, fontWeight: FontWeight.bold, marginTop: Spacing.xs},
  headline: {fontSize: FontSize.base, color: Colors.neutral[700], fontWeight: FontWeight.semibold, lineHeight: 22, marginTop: Spacing.sm},
  resultSectionTitle: {fontSize: FontSize.base, color: Colors.neutral[900], fontWeight: FontWeight.bold, marginTop: Spacing.base, marginBottom: Spacing.sm},
  recommendation: {marginBottom: 12},
  recommendationAction: {fontSize: FontSize.base, color: Colors.neutral[900], fontWeight: FontWeight.semibold, lineHeight: 22},
  recommendationMeta: {fontSize: FontSize.sm, color: Colors.primary[700], marginVertical: Spacing.xs},

  errorText: {
    color: Colors.error[600],
    fontSize: FontSize.sm,
    marginTop: 12,
  },

  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 16,
    backgroundColor: Colors.neutral[50],
    padding: 10,
    borderRadius: 10,
  },

  disclaimerText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.neutral[500],
    lineHeight: 19,
  },
});
