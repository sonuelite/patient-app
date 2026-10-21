import React, {useRef, useState} from 'react';
import {ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ArrowLeft, ArrowRight, Building2, ClipboardList, FileText, FlaskConical, Info, Plus, SquarePen, X} from 'lucide-react-native';
import {Colors, FontSize, FontWeight, Radius, Spacing} from '../../../constants/theme';
import type {LabCatalogTest} from '../../../network/api';
import {createDirectPatientLabOrder} from '../../../network/api';
import {getErrorMessage} from '../../../utils/apiError';
import moment from 'moment';

type Props = {patientId: string; submitting: boolean; onSubmittingChange: (value: boolean) => void; tests: LabCatalogTest[]; onBack: () => void; onRemove: (id: number) => void; onClear: () => void};
const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;

const ShowSelectedTest = ({patientId, submitting, onSubmittingChange, tests, onBack, onRemove, onClear}: Props) => {
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState('');
  const [orderDate, setOrderDate] = useState(() => moment().format('YYYY-MM-DD'));
  const submittingRef = useRef(false);
  const submitOrder = async () => {
    if (submittingRef.current || submitting || !tests.length) {return;}
    const id = Number(patientId);
    if (!Number.isSafeInteger(id) || id <= 0) {
      Alert.alert('Unable to book tests', 'Please select a valid patient before booking.');
      return;
    }
    if (!moment(orderDate, 'YYYY-MM-DD', true).isValid() || moment(orderDate).isBefore(moment(), 'day')) {
      Alert.alert('Invalid order date', 'Enter today or a future date in YYYY-MM-DD format.');
      return;
    }
    submittingRef.current = true;
    onSubmittingChange(true);
    try {
      const result = await createDirectPatientLabOrder({
        patient_id: id,
        laboratory_tests: tests.map(test => ({test_id: test.id})),
        payment_mode: 'COD',
        order_date: orderDate,
      });
      onClear();
      setNotes('');
      onBack();
      Alert.alert('Order placed', result.message || 'Your lab order has been placed. Payment mode: COD.');
    } catch (error) {
      Alert.alert('Unable to place order', getErrorMessage(error, 'Please try again.'));
    } finally {
      submittingRef.current = false;
      onSubmittingChange(false);
    }
  };
  const total = tests.reduce((sum, test) => sum + test.price, 0);
  const hospitals = [...new Set(tests.map(test => test.hospital_name).filter(Boolean))];
  return (
    <KeyboardAvoidingView style={[styles.screen, {paddingTop: insets.top}]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <TouchableOpacity disabled={submitting} onPress={onBack} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Back to test selection"><ArrowLeft size={23} color={Colors.neutral[900]} /></TouchableOpacity>
        <Text style={styles.title}>Book Tests</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.hospitalCard}>
          <View style={styles.hospitalIcon}><Building2 size={27} color={Colors.primary[600]} /></View>
          <View style={styles.flex}><Text style={styles.caption}>Your test booking with</Text><Text style={styles.hospitalName}>{hospitals.join(', ') || 'Your hospital'}</Text><Text style={styles.caption}>Review your selected tests below.</Text></View>
        </View>
        <View style={styles.sectionRow}><Text style={styles.sectionTitle}>Selected tests ({tests.length})</Text><TouchableOpacity onPress={onClear} disabled={submitting || !tests.length} accessibilityRole="button" style={styles.textButton}><Text style={styles.link}>Clear All</Text></TouchableOpacity></View>
        {tests.map(test => (
          <View key={test.id} style={styles.testCard}>
            <View style={styles.testIcon}><FlaskConical size={27} color={Colors.primary[600]} /></View>
            <View style={styles.flex}>
              <View style={styles.testTitleRow}><Text style={styles.testName}>{test.test_name.trim()}</Text><Text style={styles.price}>{money(test.price)}</Text></View>
              <TouchableOpacity style={styles.preparation} onPress={() => Alert.alert('Test preparation', test.patient_instructions?.trim() || 'Please contact your hospital for preparation instructions.')} accessibilityRole="button" accessibilityLabel={`Read preparation for ${test.test_name.trim()}`}><ClipboardList size={14} color={Colors.primary[600]} /><Text style={[styles.link, styles.underlined]}>Read Test Preparation</Text></TouchableOpacity>
              <View style={styles.labRow}><Text style={styles.labName}>{test.external_lab_name || test.hospital_name || 'Hospital laboratory'}</Text></View>
              <View style={styles.report}><FileText size={14} color={Colors.neutral[500]} /><Text style={styles.reportText}>{test.reporting_time ? `E-Reports: ${test.reporting_time}` : 'Report timing to be confirmed'}</Text></View>
            </View>
            <TouchableOpacity disabled={submitting} onPress={() => onRemove(test.id)} style={styles.removeButton} accessibilityRole="button" accessibilityLabel={`Remove ${test.test_name.trim()}`}><X size={16} color={Colors.neutral[600]} /></TouchableOpacity>
          </View>
        ))}
        {!tests.length && <View style={styles.empty}><FlaskConical size={30} color={Colors.neutral[400]} /><Text style={styles.sectionTitle}>No tests selected</Text><Text style={styles.caption}>Add tests to review your booking.</Text></View>}
        <Text style={styles.label}>Order Date</Text>
        <TextInput value={orderDate} onChangeText={setOrderDate} editable={!submitting} placeholder="YYYY-MM-DD" maxLength={10} autoCorrect={false} style={styles.notesInput} accessibilityLabel="Order date in YYYY-MM-DD format" />
        <Text style={styles.caption}>Payment mode: Cash on delivery (COD)</Text>
        <View style={styles.notesLabel}><SquarePen size={17} color={Colors.primary[600]} /><Text style={styles.label}>Clinical Notes <Text style={styles.caption}>(Optional)</Text></Text></View>
        <TextInput editable={!submitting} multiline value={notes} onChangeText={setNotes} maxLength={300} placeholder="Add any clinical notes for the lab (e.g. symptoms, doctor reference, special instructions)" placeholderTextColor={Colors.neutral[400]} style={styles.notesInput} textAlignVertical="top" accessibilityLabel="Clinical notes, optional" />
        <Text style={styles.counter}>{notes.length}/300</Text>
        <TouchableOpacity style={styles.addButton} disabled={submitting} onPress={onBack} accessibilityRole="button"><View style={styles.plus}><Plus size={17} color="white" /></View><Text style={styles.link}>Add More Tests</Text></TouchableOpacity>
        <View style={styles.information}><Info size={22} color={Colors.primary[500]} /><View style={styles.flex}><Text style={styles.label}>Important Information</Text><Text style={styles.informationText}>Preparation instructions may vary for each test. Please read the test preparation details before booking.</Text></View></View>
        <Text style={styles.sectionTitle}>Bill Summary</Text>
        <View style={styles.bill}><View style={styles.billRow}><Text style={styles.caption}>Item Total ({tests.length} {tests.length === 1 ? 'test' : 'tests'})</Text><Text style={styles.price}>{money(total)}</Text></View><View style={styles.billRow}><Text style={styles.caption}>Sample Pickup Charges</Text><Text style={styles.caption}>To be confirmed</Text></View></View>
      </ScrollView>
      <View style={[styles.footer, {paddingBottom: Math.max(insets.bottom, 12)}]}>
        <View style={styles.flex}><Text style={styles.caption}>Total Amount</Text><Text style={styles.total}>{money(total)}</Text></View>
        <TouchableOpacity disabled={submitting || !tests.length} style={[styles.continueButton, (submitting || !tests.length) && styles.disabled]} onPress={submitOrder} accessibilityRole="button" accessibilityState={{disabled: submitting || !tests.length, busy: submitting}}>{submitting ? <ActivityIndicator color={Colors.neutral[0]} /> : <><Text style={styles.continueText}>Pay Now</Text><ArrowRight size={18} color="white" /></>}</TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};
export default ShowSelectedTest;

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: Colors.neutral[50]},
  flex: {flex: 1},
  header: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm},
  iconButton: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  title: {fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.neutral[900]},
  content: {padding: Spacing.base, paddingTop: Spacing.xs, paddingBottom: Spacing.xl},
  hospitalCard: {flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.neutral[200], backgroundColor: Colors.neutral[0], marginBottom: Spacing.sm},
  hospitalIcon: {width: 50, height: 50, borderRadius: 25, backgroundColor: Colors.primary[100], alignItems: 'center', justifyContent: 'center'},
  hospitalName: {fontSize: FontSize.base, color: Colors.neutral[900], fontWeight: FontWeight.bold, marginVertical: 3},
  caption: {fontSize: FontSize.sm, color: Colors.neutral[500], lineHeight: 17},
  sectionRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4},
  sectionTitle: {fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.neutral[900]},
  textButton: {minHeight: 40, justifyContent: 'center', paddingLeft: 12},
  link: {fontSize: 12, color: Colors.primary[600], fontWeight: FontWeight.medium},
  testCard: {backgroundColor: Colors.neutral[0], flexDirection: 'row', gap: 10, padding: 12, borderWidth: 1, borderColor: Colors.neutral[200], borderRadius: Radius.md, marginBottom: 9},
  testIcon: {width: 42, height: 46, borderRadius: 12, backgroundColor: Colors.primary[50], alignItems: 'center', justifyContent: 'center'},
  testTitleRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 8},
  testName: {flex: 1, fontSize: FontSize.sm, lineHeight: 19, fontWeight: FontWeight.semibold, color: Colors.neutral[900]},
  price: {fontSize: 13, fontWeight: FontWeight.semibold, color: Colors.neutral[900]},
  preparation: {flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8},
  underlined: {textDecorationLine: 'underline', flexShrink: 1},
  labRow: {flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8},
  labName: {flexShrink: 1, fontSize: 11, color: Colors.neutral[500]},
  report: {flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 5, padding: 6, backgroundColor: Colors.neutral[50]},
  reportText: {flex: 1, fontSize: 11, color: Colors.neutral[500]},
  removeButton: {width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.neutral[100]},
  empty: {paddingVertical: 28, alignItems: 'center', gap: 8},
  notesLabel: {flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3, marginBottom: 8},
  label: {fontSize: 12, fontWeight: FontWeight.semibold, color: Colors.neutral[900]},
  notesInput: {backgroundColor: Colors.neutral[0], minHeight: 72, borderWidth: 1, borderColor: Colors.neutral[200], borderRadius: 9, padding: 12, fontSize: 12, lineHeight: 18, color: Colors.neutral[900]},
  counter: {fontSize: 10, color: Colors.neutral[400], textAlign: 'right', marginVertical: 4},
  addButton: {minHeight: 44, borderWidth: 1, backgroundColor: Colors.neutral[0], borderColor: Colors.primary[600], borderRadius: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10},
  plus: {width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary[600]},
  information: {flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 13, backgroundColor: Colors.primary[50], borderRadius: 10, marginVertical: 12},
  informationText: {fontSize: 11, lineHeight: 16, color: Colors.neutral[500], marginTop: 4},
  bill: {backgroundColor: Colors.neutral[0], borderWidth: 1, borderColor: Colors.neutral[200], borderRadius: Radius.md, padding: 13, gap: 10, marginTop: 9},
  billRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10},
  footer: {flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderTopWidth: 1, borderColor: Colors.neutral[200], backgroundColor: Colors.neutral[0]},
  total: {fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.neutral[900], marginTop: 2},
  continueButton: {flex: 1, minHeight: 48, borderRadius: Radius.sm, backgroundColor: Colors.primary[600], flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10},
  continueText: {fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.neutral[0]},
  disabled: {opacity: 0.4},
});
