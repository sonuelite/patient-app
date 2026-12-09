import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import {
  Colors,
  Spacing,
  FontSize,
  FontWeight,
  Radius,
  Shadows,
} from '../../../constants/theme';

import { Card, Badge, SectionHeader } from '../../../components/ui/Card';

import { StatusBadge } from '../../../components/ui/DataDisplay';

import { StatTile, InfoRow, SectionCard } from '../../../components/ui/Widgets';

import {
  Bell,
  Calendar,
  FileText,
  Pill,
  FlaskConical,
  Receipt,
  ShoppingBag,
  Siren,
  Stethoscope,
  Video,
  ChevronRight,
  Heart,
  Droplet,
  Wind,
  Clock,
  CheckCircle,
  AlertCircle,
  Syringe,
  BedDouble,
  UserCheck,
  MapPin,
  ChevronDown,
  BrainCircuit,
} from 'lucide-react-native';

import { useApp } from '../../../context/AppContext';
import { useAppSelector } from '../../../store/hooks';
import {
  selectPatient,
  selectPatientId,
  selectAccessToken,
} from '../../../store/selectors';
import {
  getAllRelatedPatients,
  getPatientPrediction,
  PatientPredictionResponse,
  type RelatedPatient,
} from '../../../network/api';
import { getErrorMessage } from '../../../utils/apiError';
import FlashCard from '../../../components/flashcard/FlashCard';
import { usePatientVitals } from '../../../hooks/usePatientVitals';
import SymptomCheckerModal from '../../../components/symptomChecker/SymptomCheckerModal';

export default function PatientHomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [showAlert, setShowAlert] = useState(true);

  const authPatient = useAppSelector(selectPatient);

  const parentPatientId = useAppSelector(selectPatientId);
  const accessToken = useAppSelector(selectAccessToken);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [memberState, setMemberState] = useState<{
    ownerId: number | null;
    records: RelatedPatient[];
  }>({ ownerId: null, records: [] });
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [membersError, setMembersError] = useState<string | null>(null);
  const memberRequest = useRef<AbortController | null>(null);
  const [showSymptomChecker, setShowSymptomChecker] = useState(false);
const [predictionData, setPredictionData] = useState<PatientPredictionResponse | null>(null);

const [predictionLoading, setPredictionLoading] = useState(false);

  const {
    currentPatientId,
    setCurrentPatientId,
    patients,
    appointments,
    prescriptions,
    labOrders,
    bills,
    notifications,
    medicationReminders,
    showToast,
  } = useApp();

  const loadMembers = useCallback(async () => {
    memberRequest.current?.abort();
    const controller = new AbortController();
    memberRequest.current = controller;
    setMembersError(null);
    if (parentPatientId === null || !accessToken) {
      setMemberState({ ownerId: null, records: [] });
      setLoadingMembers(false);
      return;
    }
    setLoadingMembers(true);
    try {
      const records = await getAllRelatedPatients(
        parentPatientId,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        setMemberState({ ownerId: parentPatientId, records });
      }
    } catch (error: unknown) {
      if (!controller.signal.aborted) {
        setMembersError(
          getErrorMessage(error, 'Unable to load family members'),
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoadingMembers(false);
      }
    }
  }, [parentPatientId, accessToken]);

  const handleOpenSymptomChecker = async () => {
  if (predictionLoading) {
    return;
  }

  if (!dashboardPatientId) {
    showToast('Patient information is unavailable', 'error');
    return;
  }

  try {
    setPredictionLoading(true);
    setPredictionData(null);

    const response = await getPatientPrediction(
      dashboardPatientId,
    );

    console.log('Patient Prediction API Success:', {
      success: response.success,
      vitalsCount: response.vitals.latest.count,
      laboratoryCount: response.laboratory.count,
      radiologyCount: response.radiology.count,
    });

    setPredictionData(response);
    setShowSymptomChecker(true);
  } catch (error) {
    showToast(
      getErrorMessage(
        error,
        'Unable to fetch patient medical data',
      ),
      'error',
    );
  } finally {
    setPredictionLoading(false);
  }
};

  useFocusEffect(
    useCallback(() => {
      setSelectorOpen(false);
      loadMembers();
      return () => {
        memberRequest.current?.abort();
      };
    }, [loadMembers]),
  );

  const relatedPatients =
    memberState.ownerId === parentPatientId && accessToken
      ? memberState.records
      : [];
  const profileOptions = relatedPatients.map(member => ({
    id: String(member.patient_id),
    name:
      [member.first_name, member.last_name].filter(Boolean).join(' ').trim() ||
      'Patient',
    uhid: member.uhid,
    photo: member.photo,
    relation: member.relation_of || 'Family member',
  }));
  if (
    authPatient &&
    !profileOptions.some(option => option.id === String(parentPatientId))
  ) {
    profileOptions.unshift({
      id: String(parentPatientId),
      name:
        [authPatient.first_name, authPatient.last_name]
          .filter(Boolean)
          .join(' ')
          .trim() || 'Patient',
      uhid: authPatient.uhid,
      photo: authPatient.photo,
      relation: 'Self',
    });
  }
  const selectedProfile =
    profileOptions.find(option => option.id === currentPatientId) ||
    profileOptions.find(option => option.id === String(parentPatientId));
  const dashboardPatientId = selectedProfile?.id || '';
  const patient = patients.find(p => p.id === dashboardPatientId);
  const patientName = selectedProfile?.name || 'Patient';
  const patientUhid = selectedProfile?.uhid || '—';
  const patientPhoto = selectedProfile?.photo || null;

  const upcomingAppt = appointments.find(
    a =>
      a.patientId === dashboardPatientId &&
      (a.status === 'confirmed' || a.status === 'checked-in'),
  );

  const latestRx = prescriptions.find(p => p.patientId === dashboardPatientId);

  const latestLab = labOrders.find(l => l.patientId === dashboardPatientId);

  const latestBill = bills.find(b => b.patientId === dashboardPatientId);

  const unreadCount = notifications.filter(
    n => n.patientId === dashboardPatientId && !n.read,
  ).length;

  const {
    vital: latestVital,
    loading: loadingVitals,
    error: vitalsError,
    retry: retryVitals,
  } = usePatientVitals(dashboardPatientId);

  const activeMeds = medicationReminders.filter(
    m => m.patientId === dashboardPatientId && m.active,
  );

  const pendingLabs = labOrders.filter(
    l =>
      l.patientId === dashboardPatientId &&
      (l.status === 'ordered' ||
        l.status === 'collected' ||
        l.status === 'processing'),
  );

  const unpaidBills = bills.filter(
    b => b.patientId === dashboardPatientId && b.status !== 'paid',
  );

  const hour = new Date().getHours();

  const greeting =
    hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const goTo = (screen: string, params?: any) => {
    navigation.navigate(screen, params);
  };

  const quickActions = [
    {
      label: 'Book Visit',
      icon: Calendar,
      color: Colors.primary[600],
      route: 'FindDoctor',
    },
    {
      label: 'Find Doctor',
      icon: Stethoscope,
      color: Colors.success[600],
      route: 'FindDoctor',
    },
    {
      label: 'My Records',
      icon: FileText,
      color: Colors.accent[600],
      route: 'records',
    },
    {
      label: 'Pharmacy',
      icon: ShoppingBag,
      color: Colors.teal[600],
      route: 'PharmacyScreen',
    },
    {
      label: 'Lab Tests',
      icon: FlaskConical,
      color: Colors.warning[600],
      route: 'BookTestsScreen',
    },
    {
      label: 'Radiology Tests',
      icon: FlaskConical,
      color: Colors.warning[600],
      route: 'BookRadiologyTest',
    },
    {
      label: 'Billing',
      icon: Receipt,
      color: Colors.secondary[600],
      route: 'BillingScreen',
    },
    {
      label: 'Emergency',
      icon: Siren,
      color: Colors.error[600],
      route: 'EmergencyScreen',
    },
    {
      label: 'My Profile',
      icon: UserCheck,
      color: Colors.neutral[600],
      route: 'profile',
    },
  ];


  const handleAnalyzeSymptoms = async (symptoms: string): Promise<string> => {
    if (!dashboardPatientId) {
      throw new Error('Patient is unavailable');
    }

    // Temporary mock response for UI testing
    await new Promise(resolve => setTimeout(resolve, 1500));

    return (
      'This is a demo response. No medical analysis ' +
      'has been performed. The AI API is not connected yet.'
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + Spacing.md,
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Text style={styles.greeting}>{greeting},</Text>

              <TouchableOpacity
                style={styles.patientSelector}
                accessibilityRole="button"
                accessibilityLabel={`Select patient, current patient ${patientName}`}
                accessibilityState={{ expanded: selectorOpen }}
                onPress={() => setSelectorOpen(open => !open)}
              >
                <Text style={styles.patientName} numberOfLines={1}>
                  {patientName}
                </Text>
                <ChevronDown size={20} color={Colors.neutral[0]} />
              </TouchableOpacity>

              <View style={styles.headerIdRow}>
                <Text style={styles.patientId}>
                  {/* ID: {patient.id} */}
                  UHID: {patientUhid}
                </Text>

                {patient?.bloodGroup && (
                  <View style={styles.bloodBadge}>
                    <Droplet size={10} color={Colors.error[500]} />

                    <Text style={styles.bloodText}>{patient.bloodGroup}</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.headerRight}>
              <TouchableOpacity
                onPress={() => goTo('Notifications')}
                style={styles.bellWrap}
              >
                <Bell size={22} color={Colors.neutral[0]} />
              </TouchableOpacity>

              <TouchableOpacity onPress={() => goTo('Profile')}>
                {patientPhoto ? (
                  <Image source={{ uri: patientPhoto }} style={styles.avatar} />
                ) : (
                  <View
                    style={[
                      styles.avatar,
                      {
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: Colors.primary[600],
                      },
                    ]}
                  >
                    <UserCheck size={22} color={Colors.neutral[0]} />
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
          {selectorOpen && (
            <View style={styles.profileDropdown}>
              <Text style={styles.selectorTitle}>Select patient</Text>
              {loadingMembers && (
                <ActivityIndicator color={Colors.primary[600]} />
              )}
              {membersError && (
                <View>
                  <Text style={styles.selectorError}>{membersError}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={loadMembers}
                  >
                    <Text style={styles.retryText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              )}
              <ScrollView style={styles.profileList} nestedScrollEnabled>
                {profileOptions.map(option => (
                  <TouchableOpacity
                    key={option.id}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: option.id === dashboardPatientId,
                    }}
                    style={[
                      styles.profileOption,
                      option.id === dashboardPatientId && styles.selectedOption,
                    ]}
                    onPress={() => {
                      setCurrentPatientId(option.id);
                      setSelectorOpen(false);
                    }}
                  >
                    <View style={styles.profileInfo}>
                      <Text style={styles.profileName}>{option.name}</Text>
                      <Text style={styles.profileMeta}>
                        {option.relation} · UHID: {option.uhid || '—'}
                      </Text>
                    </View>
                    {option.id === dashboardPatientId && (
                      <CheckCircle size={20} color={Colors.primary[600]} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
        {showAlert && (
          <FlashCard
            type="critical"
            title="Critical Alert"
            message="Patient has a severe penicillin allergy."
            onClose={() => setShowAlert(false)}
          />
        )}
        <View style={styles.body}>
          {/* Health Snapshot */}
          <SectionHeader
            title="Health Snapshot"
            action="View all"
            onAction={() =>
              goTo('VitalsScreen', { patientId: dashboardPatientId })
            }
          />
          {loadingVitals && <ActivityIndicator color={Colors.primary[600]} />}
          {vitalsError && (
            <View>
              <Text style={styles.selectorError}>{vitalsError}</Text>
              <TouchableOpacity
                onPress={retryVitals}
                accessibilityRole="button"
              >
                <Text style={styles.retryText}>Retry vitals</Text>
              </TouchableOpacity>
            </View>
          )}
          {!loadingVitals && !vitalsError && !latestVital && (
            <Text style={styles.profileMeta}>
              No vitals recorded for this patient yet.
            </Text>
          )}
          <View style={styles.healthBar}>
            <StatTile
              label="Systolic BP"
              value={
                latestVital?.systolic != null
                  ? String(latestVital.systolic)
                  : '--'
              }
              icon={<Heart size={18} color={Colors.error[600]} />}
              color="error"
              size="sm"
            />

            <StatTile
              label="Diastolic BP"
              value={
                latestVital?.diastolic != null
                  ? String(latestVital.diastolic)
                  : '--'
              }
              icon={<Wind size={18} color={Colors.teal[600]} />}
              color="teal"
              size="sm"
            />

            <StatTile
              label="Computed MAP"
              value={latestVital?.map != null ? String(latestVital.map) : '--'}
              icon={<Droplet size={18} color={Colors.accent[600]} />}
              color="accent"
              size="sm"
            />
          </View>

          {/* Quick Actions */}
          <SectionHeader title="Quick Actions" />

          <View style={styles.quickGrid}>
            {quickActions.map((action, i) => {
              const Icon = action.icon;

              return (
                <TouchableOpacity
                  key={i}
                  style={styles.quickItem}
                  onPress={() => goTo(action.route)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.quickIcon,
                      {
                        backgroundColor: action.color + '15',
                      },
                    ]}
                  >
                    <Icon size={22} color={action.color} />
                  </View>

                  <Text style={styles.quickLabel}>{action.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Pending Lab Tests */}
          {pendingLabs.length > 0 && (
            <>
              <SectionHeader
                title="Pending Lab Tests"
                action="View All"
                onAction={() => goTo('Records')}
              />

              <SectionCard
                title="Lab Work"
                icon={<FlaskConical size={16} color={Colors.warning[600]} />}
              >
                {pendingLabs.slice(0, 3).map((lab, i) => (
                  <View key={i} style={styles.labItem}>
                    <View
                      style={[
                        styles.labIcon,
                        {
                          backgroundColor: Colors.warning[50],
                        },
                      ]}
                    >
                      <FlaskConical size={16} color={Colors.warning[600]} />
                    </View>

                    <View style={styles.labInfo}>
                      <Text style={styles.labName}>{lab.test}</Text>

                      <Text style={styles.labDate}>Ordered: {lab.date}</Text>
                    </View>

                    <StatusBadge status={lab.status} />
                  </View>
                ))}
              </SectionCard>
            </>
          )}
        </View>
      </ScrollView>

      {/* Symptom Checker FAB */}
<TouchableOpacity
  style={[
    styles.symptomCheckerFab,
    predictionLoading && {opacity: 0.7},
  ]}
  onPress={handleOpenSymptomChecker}
  disabled={predictionLoading}
  activeOpacity={0.8}>
  {predictionLoading ? (
    <ActivityIndicator
      size="small"
      color="#FFFFFF"
    />
  ) : (
    <BrainCircuit
      size={26}
      color="#FFFFFF"
    />
  )}
</TouchableOpacity>

      {/* Emergency FAB */}
      <TouchableOpacity
        style={styles.emergencyFab}
        onPress={() => goTo('Emergency')}
        activeOpacity={0.85}
      >
        <Siren size={24} color="#fff" />
      </TouchableOpacity>
      <SymptomCheckerModal
        key={dashboardPatientId}
        visible={showSymptomChecker}
        patientName={patientName}
        onClose={() => setShowSymptomChecker(false)}
        onAnalyze={handleAnalyzeSymptoms}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  patientSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  profileDropdown: {
    marginTop: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.neutral[0],
  },
  selectorTitle: {
    padding: Spacing.sm,
    color: Colors.neutral[600],
    fontWeight: FontWeight.semibold,
  },
  profileList: { maxHeight: 260 },
  profileOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.md,
    gap: Spacing.sm,
  },
  selectedOption: { backgroundColor: Colors.primary[50] },
  profileInfo: { flex: 1 },
  profileName: {
    color: Colors.neutral[900],
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
  },
  profileMeta: {
    color: Colors.neutral[500],
    fontSize: FontSize.xs,
    marginTop: 4,
  },
  selectorError: { color: Colors.error[600], padding: Spacing.sm },
  retryText: {
    color: Colors.primary[600],
    padding: Spacing.sm,
    fontWeight: FontWeight.semibold,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.neutral[50],
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 100,
  },

  header: {
    backgroundColor: Colors.primary[700],
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xl,
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
    ...Shadows.lg,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerLeft: {
    flex: 1,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  greeting: {
    fontSize: FontSize.base,
    color: Colors.primary[200],
    fontWeight: FontWeight.medium,
  },

  patientName: {
    flexShrink: 1,
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.extrabold,
    color: Colors.neutral[0],
  },

  headerIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 4,
  },

  patientId: {
    fontSize: FontSize.xs,
    color: Colors.primary[300],
    fontWeight: FontWeight.medium,
  },

  bloodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },

  bloodText: {
    fontSize: FontSize.xs,
    color: Colors.neutral[0],
    fontWeight: FontWeight.semibold,
  },

  bellWrap: {
    padding: Spacing.sm,
    position: 'relative',
  },

  bellDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error[500],
    alignItems: 'center',
    justifyContent: 'center',
  },

  bellDotText: {
    fontSize: 9,
    color: '#fff',
    fontWeight: FontWeight.bold,
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.neutral[0],
  },

  body: {
    padding: Spacing.base,
    paddingTop: Spacing.md,
  },

  healthBar: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },

  apptCard: {
    marginBottom: Spacing.md,
  },

  apptTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },

  apptDoctorInfo: {
    flex: 1,
  },

  apptDoctorName: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[900],
  },

  apptSpec: {
    fontSize: FontSize.sm,
    color: Colors.neutral[500],
    marginTop: 2,
  },

  apptDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.lg,
    marginBottom: Spacing.md,
  },

  apptDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  apptDetailText: {
    fontSize: FontSize.sm,
    color: Colors.neutral[600],
  },

  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingVertical: Spacing.sm,
  },

  stepItem: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },

  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.neutral[200],
  },

  stepCircleDone: {
    backgroundColor: Colors.primary[600],
    borderColor: Colors.primary[600],
  },

  stepNum: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[400],
  },

  stepLabel: {
    fontSize: 9,
    color: Colors.neutral[400],
    marginTop: Spacing.xs,
    fontWeight: FontWeight.medium,
    textAlign: 'center',
  },

  stepLabelDone: {
    color: Colors.primary[700],
    fontWeight: FontWeight.semibold,
  },

  stepLine: {
    position: 'absolute',
    top: 14,
    left: '55%',
    right: '-45%',
    height: 2,
    backgroundColor: Colors.neutral[200],
  },

  stepLineDone: {
    backgroundColor: Colors.primary[500],
  },

  apptActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },

  viewBtn: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
    backgroundColor: Colors.neutral[100],
    alignItems: 'center',
  },

  viewBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[700],
  },

  joinBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },

  joinBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: '#fff',
  },

  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },

  quickItem: {
    width: '23%',
    alignItems: 'center',
  },

  quickIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },

  quickLabel: {
    fontSize: FontSize.xs,
    color: Colors.neutral[700],
    fontWeight: FontWeight.medium,
    textAlign: 'center',
  },

  medItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[50],
  },

  medIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },

  medInfo: {
    flex: 1,
  },

  medName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[900],
  },

  medDose: {
    fontSize: FontSize.xs,
    color: Colors.neutral[400],
    marginTop: 2,
  },

  medTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  medTimeText: {
    fontSize: FontSize.xs,
    color: Colors.warning[600],
    fontWeight: FontWeight.semibold,
  },

  labItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[50],
  },

  labIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },

  labInfo: {
    flex: 1,
  },

  labName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[900],
  },

  labDate: {
    fontSize: FontSize.xs,
    color: Colors.neutral[400],
    marginTop: 2,
  },

  recentList: {
    gap: Spacing.sm,
  },

  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },

  recentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },

  recentInfo: {
    flex: 1,
  },

  recentTitle: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[900],
  },

  recentDesc: {
    fontSize: FontSize.sm,
    color: Colors.neutral[400],
    marginTop: 2,
  },

  ipdCard: {
    marginBottom: Spacing.md,
  },

  ipdHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },

  ipdTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },

  ipdIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.error[50],
    alignItems: 'center',
    justifyContent: 'center',
  },

  ipdTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[900],
  },

  ipdInfoBox: {
    backgroundColor: Colors.neutral[50],
    borderRadius: Radius.md,
    padding: Spacing.sm,
  },

  billAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warning[50],
    borderRadius: Radius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.warning[200],
  },

  billAlertIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.warning[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },

  billAlertInfo: {
    flex: 1,
  },

  billAlertTitle: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
    color: Colors.warning[800],
  },

  billAlertDesc: {
    fontSize: FontSize.sm,
    color: Colors.warning[700],
    marginTop: 2,
  },

  emergencyFab: {
    position: 'absolute',
    bottom: 80,
    right: Spacing.base,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.error[600],
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.xl,
  },

  symptomCheckerFab: {
    position: 'absolute',
    bottom: 148,
    right: Spacing.base,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.xl,
  },
});
