import React, {useEffect, useRef, useState} from 'react';
import {useIsFocused} from '@react-navigation/native';
import moment from 'moment';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  useWindowDimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  Receipt,
  FileText,
  Download,
  CalendarDays,
  CreditCard,
  Smartphone,
  Building,
  Banknote,
  ShieldCheck,
  Check,
  X,
} from 'lucide-react-native';

import {
  Colors,
  Spacing,
  FontSize,
  FontWeight,
  Radius,
} from '../../../constants/theme';
import BackHeader from '../../../components/backHeader/BackHeader';
import {showToast} from '../../../utils/toast';
import {useApp} from '../../../context/AppContext';
import type {Bill} from '../../../types';
import {getPatientLabBills, getPatientRadiologyBills} from '../../../network/api';
import {getErrorMessage} from '../../../utils/apiError';
import {downloadLabBill, downloadRadiologyBill} from '../../../utils/downloadLabReport';

type LabBillCard = Bill & {paymentMode: string; kind: 'lab' | 'radiology'};

type BillTab = 'pending' | 'paid' | 'insurance';

type PaymentMethod =
  | 'upi'
  | 'card'
  | 'netbanking'
  | 'cash'
  | 'insurance';

const tabs: BillTab[] = ['pending', 'paid', 'insurance'];

const paymentMethods = [
  {id: 'upi', label: 'UPI', icon: Smartphone},
  {id: 'card', label: 'Card', icon: CreditCard},
  {id: 'netbanking', label: 'Net Banking', icon: Building},
  {id: 'cash', label: 'Cash', icon: Banknote},
  {id: 'insurance', label: 'Insurance', icon: ShieldCheck},
] as const;

const formatAmount = (amount: number) =>
  `₹${amount.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

export default function BillingScreen() {
  const insets = useSafeAreaInsets();
  const {width, fontScale} = useWindowDimensions();
  const singleColumn = width < 350 || fontScale > 1.2;

  const {currentPatientId} = useApp();
  const isFocused = useIsFocused();
  const [billData, setBillData] = useState<{patientId: string; bills: LabBillCard[]}>({patientId: '', bills: []});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [downloadingBill, setDownloadingBill] = useState<string | null>(null);
  const downloadInProgress = useRef(false);
  const mounted = useRef(true);
  const lastPatientId = useRef<string | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {mounted.current = false;};
  }, []);

  const [tab, setTab] = useState<BillTab>('paid');
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('upi');

  useEffect(() => {
    if (!isFocused) {return;}
    let active = true;
    const controller = new AbortController();
    // setLoading(true);
    // if (retry === 0) {
    //   setLoading(true);
    // } else {
    //   setRefreshing(true);
    // }
    // setError(null);
    // setShowPayment(false);
    // setSelectedBill(null);
    // setBillData({patientId: currentPatientId, bills: []});
    const patientChanged =
  lastPatientId.current !== currentPatientId;

  lastPatientId.current = currentPatientId;

  if (patientChanged) {
    // Clear bills only when patient changes
    setLoading(true);
    setRefreshing(false);

    setBillData({
      patientId: currentPatientId,
      bills: [],
    });
  } else {
    // Keep existing bills during refresh
    setLoading(false);
    setRefreshing(true);
  }

  setError(null);
  setShowPayment(false);
  setSelectedBill(null);
    const loadBills = async () => {
      try {
        const patientId = Number(currentPatientId);
        if (!Number.isSafeInteger(patientId) || patientId <= 0) {
          throw new Error('Please select a valid patient to view bills.');
        }
        const [labBills, radiologyBills] = await Promise.all([
          getPatientLabBills(patientId, controller.signal),
          getPatientRadiologyBills(patientId, controller.signal),
        ]);
        const data = [
          ...labBills.map(bill => ({...bill, kind: 'lab' as const})),
          ...radiologyBills.map(bill => ({...bill, kind: 'radiology' as const})),
        ];
        const mapped: LabBillCard[] = data
          .filter(bill => String(bill.patient_id) === String(patientId))
          .sort((a, b) => {
            const firstTime = Date.parse(a.bill_date);
            const secondTime = Date.parse(b.bill_date);
            const firstValid = Number.isFinite(firstTime);
            const secondValid = Number.isFinite(secondTime);
            if (!firstValid) {return secondValid ? 1 : 0;}
            if (!secondValid) {return -1;}
            return secondTime - firstTime;
          })
          .map(bill => {
            const status = bill.payment_status.toUpperCase();
            const insurance = status === 'INSURANCE' || bill.payment_mode?.toUpperCase() === 'INSURANCE';
            return {
              id: String(bill.bill_id),
              kind: bill.kind,
              orderId: bill.order_id,
              invoiceNumber: bill.bill_no,
              patientId: currentPatientId,
              patientName: '',
              hospital: '',
              description: `${bill.kind === 'radiology' ? 'Radiology' : 'Lab'} · Order: ${bill.order_no}`,
              date: bill.bill_date,
              amount: Number(bill.net_amount),
              paid: Number(bill.paid_amount),
              outstanding: Number(bill.remaining_amount),
              status: insurance ? 'insurance' : status === 'PAID' ? 'paid' : status === 'PARTIAL' || Number(bill.paid_amount) > 0 ? 'partial' : 'pending',
              paymentMode: bill.payment_mode || '—',
              items: [],
            };
          });
        if (active) {setBillData({patientId: currentPatientId, bills: mapped});}
      } catch (loadError) {
        if (active) {setError(getErrorMessage(loadError, 'Unable to load bills. Please try again.'));}
      } finally {
  if (active) {
    setLoading(false);
    setRefreshing(false);
  }
}
    };
    loadBills();
    return () => {active = false; controller.abort();};
  }, [currentPatientId, retry, isFocused]);

  const myBills = billData.patientId === currentPatientId ? billData.bills : [];

  const filteredBills = myBills.filter(bill => {
    if (tab === 'pending') {
      return bill.status === 'pending' || bill.status === 'partial';
    }

    if (tab === 'paid') {
      return bill.status === 'paid';
    }

    return bill.status === 'insurance';
  });

  const openPayment = (bill: Bill) => {
    if (bill.outstanding <= 0) {
      return;
    }

    setSelectedBill(bill);
    setPaymentMethod('upi');
    setShowPayment(true);
  };

  const handleDownloadBill = async (bill: LabBillCard) => {
    if (downloadInProgress.current) {return;}
    downloadInProgress.current = true;
    setDownloadingBill(`${bill.kind}-${bill.id}`);
    try {
      const download = bill.kind === 'radiology' ? downloadRadiologyBill : downloadLabBill;
      const name = await download(Number(bill.id), bill.patientId);
      if (mounted.current) {showToast(`${name} saved successfully`);}
    } catch (downloadError) {
      if (mounted.current) {showToast(getErrorMessage(downloadError, 'Unable to download bill. Please try again.'), 'error');}
    } finally {
      downloadInProgress.current = false;
      if (mounted.current) {setDownloadingBill(null);}
    }
  };

  const closePayment = () => {
    setShowPayment(false);
    setSelectedBill(null);
  };

  const handlePay = () => {
    if (!selectedBill || selectedBill.outstanding <= 0) {
      return;
    }

    // Integrate your payment API using:
    // selectedBill.id
    // selectedBill.outstanding
    // paymentMethod
    //
    // Refresh bills and show success only after the backend
    // confirms the payment.

    showToast('Payment API is not integrated yet', 'error');
  };

  return (
    <View style={styles.container}>
      <BackHeader title="My Bills" />

      <View style={styles.tabs}>
        {tabs.map(item => {
          const isActive = tab === item;

          return (
            <TouchableOpacity
              key={item}
              onPress={() => setTab(item)}
              accessibilityRole="button"
              accessibilityState={{selected: isActive}}
              style={[styles.tab, isActive && styles.tabActive]}>
              <Text
                style={[
                  styles.tabText,
                  isActive && styles.tabTextActive,
                ]}>
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        refreshControl={
        // <RefreshControl 
        // refreshing={loading} 
        // onRefresh={() => setRetry(value => value + 1)} 
        // tintColor={Colors.primary[600]} />
        <RefreshControl
  refreshing={refreshing}
  onRefresh={() => setRetry(value => value + 1)}
  tintColor={Colors.primary[600]}
/>
      }
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {paddingBottom: insets.bottom + Spacing.xxl},
        ]}
        showsVerticalScrollIndicator={false}>
        {!loading && !error && <View style={styles.summary}>
          <View style={styles.documentIcon}><FileText size={25} color="#0866FF" /></View>
          <View style={styles.summaryColumn}>
            <Text style={styles.summaryLabel}>Total {tab.charAt(0).toUpperCase() + tab.slice(1)} Bills</Text>
            <Text style={styles.summaryNumber}>{filteredBills.length}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryColumn}>
            <Text style={styles.summaryLabel}>Total Amount</Text>
            <Text style={styles.summaryTotal}>{formatAmount(filteredBills.reduce((sum, bill) => sum + bill.amount, 0))}</Text>
          </View>
        </View>}
        {loading ? (
          <View style={styles.emptyContainer}><ActivityIndicator size="large" color={Colors.primary[600]} /><Text style={styles.emptyMessage}>Loading bills...</Text></View>
        ) : error ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Unable to load bills</Text>
            <Text style={styles.emptyMessage}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => setRetry(value => value + 1)} accessibilityRole="button"><Text style={styles.payBtnText}>Retry</Text></TouchableOpacity>
          </View>
        ) : filteredBills.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Receipt size={48} color={Colors.neutral[300]} />

            <Text style={styles.emptyTitle}>
              No {tab} bills
            </Text>

            <Text style={styles.emptyMessage}>
              {tab === 'pending'
                ? 'You have no pending payments.'
                : `No ${tab} bills to show.`}
            </Text>
          </View>
        ) : (
          <View style={styles.billGrid}>{filteredBills.map(bill => (
            <View key={`${bill.kind}-${bill.id}`} style={[styles.billCard, singleColumn && styles.fullWidthCard]}>
              <View style={styles.cardToolbar}>
                <View style={styles.documentIcon}><FileText size={23} color="#0866FF" /></View>
                <TouchableOpacity style={styles.downloadButton} accessibilityRole="button" accessibilityLabel={`Download bill ${bill.invoiceNumber}`} accessibilityState={{disabled: downloadingBill !== null, busy: downloadingBill === `${bill.kind}-${bill.id}`}} disabled={downloadingBill !== null} onPress={() => handleDownloadBill(bill)}>
                  {downloadingBill === `${bill.kind}-${bill.id}` ? <ActivityIndicator size="small" color="#0866FF" /> : <Download size={20} color="#0866FF" />}
                </TouchableOpacity>
              </View>
              <View style={styles.billTop}>
                <View style={styles.billLeft}>
                  <Text style={styles.billInvoice}>
                    {bill.invoiceNumber}
                  </Text>

                  <Text style={styles.billDesc} numberOfLines={2}>
                    {bill.description}
                  </Text>

                </View>

              </View>

              <View style={styles.billBottom}>
                <View style={styles.billAmounts}>
                  <View style={styles.amountRow}>
                    <Text style={styles.amountValue}>
                      {formatAmount(bill.amount)}
                    </Text>
                  </View>


                  {bill.outstanding > 0 && (
                    <View style={styles.amountRow}>
                      <Text style={styles.amountLabel}>
                        Outstanding
                      </Text>
                      <Text style={styles.amountValueOutstanding}>
                        {formatAmount(bill.outstanding)}
                      </Text>
                    </View>
                  )}
                </View>

                {bill.outstanding > 0 && (
                  <TouchableOpacity
                    style={styles.payBtn}
                    onPress={() => openPayment(bill)}
                    accessibilityRole="button">
                    <Text style={styles.payBtnText}>Pay Now</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.cardFooter}>
                <CalendarDays size={16} color={Colors.neutral[500]} />
                <View style={styles.footerDateGroup}>
                  <Text style={styles.footerDate}>{moment(bill.date).isValid() ? moment(bill.date).format('DD MMM YYYY') : 'Date unavailable'}</Text>
                  <Text style={styles.footerDate}>{moment(bill.date).isValid() ? moment(bill.date).format('hh:mm A') : ''}</Text>
                </View>
                <View style={styles.footerDivider} />
                {bill.paymentMode.toUpperCase() === 'UPI' ? <Smartphone size={16} color={Colors.neutral[500]} /> : bill.paymentMode.toUpperCase() === 'CASH' ? <Banknote size={16} color={Colors.neutral[500]} /> : <CreditCard size={16} color={Colors.neutral[500]} />}
                <Text style={styles.footerStatus}>{bill.paymentMode}</Text>
              </View>
            </View>
          ))}</View>
        )}
      </ScrollView>

      <Modal
        visible={showPayment}
        transparent
        animationType="slide"
        onRequestClose={closePayment}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={closePayment}
            accessibilityRole="button"
            accessibilityLabel="Close payment"
          />

          <View
            style={[
              styles.paymentSheet,
              {
                paddingBottom: Math.max(
                  insets.bottom,
                  Spacing.md,
                ),
              },
            ]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Payment</Text>

              <TouchableOpacity
                onPress={closePayment}
                style={styles.closeButton}
                accessibilityRole="button"
                accessibilityLabel="Close payment">
                <X size={24} color={Colors.neutral[700]} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedBill && (
                <>
                  <View style={styles.paymentAmountCard}>
                    <Text style={styles.paymentAmountLabel}>
                      Amount to Pay
                    </Text>

                    <Text style={styles.paymentAmount}>
                      {formatAmount(selectedBill.outstanding)}
                    </Text>

                    <Text style={styles.paymentInvoice}>
                      {selectedBill.invoiceNumber}
                    </Text>
                  </View>

                  <Text style={styles.paymentLabel}>
                    Select Payment Method
                  </Text>

                  {paymentMethods.map(method => {
                    const Icon = method.icon;
                    const isSelected =
                      paymentMethod === method.id;

                    return (
                      <TouchableOpacity
                        key={method.id}
                        onPress={() =>
                          setPaymentMethod(method.id)
                        }
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: isSelected,
                        }}
                        style={[
                          styles.paymentMethod,
                          isSelected &&
                            styles.paymentMethodActive,
                        ]}>
                        <Icon
                          size={22}
                          color={
                            isSelected
                              ? Colors.primary[600]
                              : Colors.neutral[400]
                          }
                        />

                        <Text
                          style={[
                            styles.paymentMethodText,
                            isSelected &&
                              styles.paymentMethodTextActive,
                          ]}>
                          {method.label}
                        </Text>

                        {isSelected && (
                          <Check
                            size={20}
                            color={Colors.primary[600]}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}

                  <TouchableOpacity
                    style={styles.paymentButton}
                    onPress={handlePay}
                    accessibilityRole="button">
                    <Text style={styles.paymentButtonText}>
                      Pay {formatAmount(selectedBill.outstanding)}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  retryButton: {marginTop: 16, padding: 12, borderRadius: 8, backgroundColor: Colors.primary[600]},
  footerDateGroup: {flex: 1},
  summary: {flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: '#EAF3FF', borderRadius: 13, marginBottom: 12},
  summaryColumn: {flex: 1},
  summaryLabel: {fontSize: 11, color: '#737B91', lineHeight: 16},
  summaryNumber: {fontSize: 21, fontWeight: '700', color: '#0866FF', marginTop: 3},
  summaryTotal: {fontSize: 20, fontWeight: '700', color: '#111527', marginTop: 3},
  summaryDivider: {width: 1, height: 40, backgroundColor: '#C5D8F2'},
  billGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'flex-start'},
  cardToolbar: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4},
  documentIcon: {width: 40, height: 40, borderRadius: 20, backgroundColor: '#E8F2FF', alignItems: 'center', justifyContent: 'center'},
  downloadButton: {width: 44, height: 44, borderRadius: 22, backgroundColor: '#E8F2FF', alignItems: 'center', justifyContent: 'center'},
  cardFooter: {flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: 1, borderTopColor: '#EDF0F6', paddingTop: 10},
  footerDate: {fontSize: 10, color: '#737B91', lineHeight: 15},
  footerDivider: {width: 1, height: 22, backgroundColor: '#E5EAF3'},
  footerStatus: {fontSize: 10, color: '#303444', flexShrink: 1},
  container: {
    flex: 1,
    backgroundColor: Colors.neutral[50],
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.base,
  },
  tabs: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.md,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
    alignItems: 'center',
    backgroundColor: Colors.neutral[50],
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#0866FF',
    backgroundColor: Colors.primary[50],
  },
  tabText: {
    fontSize: FontSize.sm,
    color: Colors.neutral[500],
    fontWeight: FontWeight.medium,
  },
  tabTextActive: {
    color: Colors.primary[700],
    fontWeight: FontWeight.semibold,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[900],
    marginTop: Spacing.md,
  },
  emptyMessage: {
    fontSize: FontSize.sm,
    color: Colors.neutral[500],
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  billCard: {
    flexBasis: '47%',
    flexGrow: 1,
    maxWidth: '49%',
    backgroundColor: Colors.neutral[0],
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#E9EDF5',
  },
  fullWidthCard: {flexBasis: '100%', maxWidth: '100%'},
  billTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  billLeft: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  billInvoice: {
    fontSize: 13,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[900],
  },
  billDesc: {
    fontSize: 11,
    lineHeight: 16,
    color: Colors.neutral[500],
    marginTop: 2,
  },
  billDate: {
    fontSize: FontSize.xs,
    color: Colors.neutral[400],
    marginTop: 2,
  },
  statusBadge: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  paidBadge: {
    backgroundColor: Colors.success[100],
  },
  pendingBadge: {
    backgroundColor: Colors.warning[100],
  },
  insuranceBadge: {
    backgroundColor: Colors.primary[50],
  },
  statusText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    color: Colors.neutral[700],
  },
  billBottom: {
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    gap: Spacing.sm,
    marginBottom: 8,
  },
  billAmounts: {
    flex: 1,
    gap: Spacing.xs,
  },
  amountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  amountLabel: {
    fontSize: FontSize.xs,
    color: Colors.neutral[400],
  },
  amountValue: {
    fontSize: 18,
    color: Colors.neutral[900],
    fontWeight: FontWeight.bold,
  },
  amountValuePaid: {
    fontSize: FontSize.sm,
    color: Colors.success[600],
    fontWeight: FontWeight.semibold,
  },
  amountValueOutstanding: {
    fontSize: FontSize.sm,
    color: Colors.error[600],
    fontWeight: FontWeight.bold,
  },
  payBtn: {
    backgroundColor: Colors.primary[600],
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
  },
  payBtnText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
//   modalBackdrop: {
//     ...StyleSheet.absoluteFillObject,
//   },
modalBackdrop: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
},
  paymentSheet: {
    maxHeight: '90%',
    backgroundColor: Colors.neutral[0],
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.base,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  sheetTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[900],
  },
  closeButton: {
    padding: Spacing.sm,
  },
  paymentAmountCard: {
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.neutral[50],
    borderRadius: Radius.lg,
    marginBottom: Spacing.lg,
  },
  paymentAmountLabel: {
    fontSize: FontSize.base,
    color: Colors.neutral[400],
  },
  paymentAmount: {
    fontSize: FontSize.display,
    fontWeight: FontWeight.bold,
    color: Colors.primary[700],
    marginTop: Spacing.sm,
  },
  paymentInvoice: {
    fontSize: FontSize.sm,
    color: Colors.neutral[400],
    marginTop: Spacing.xs,
  },
  paymentLabel: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[700],
    marginBottom: Spacing.md,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.neutral[50],
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.neutral[200],
  },
  paymentMethodActive: {
    borderColor: Colors.primary[500],
    backgroundColor: Colors.primary[50],
  },
  paymentMethodText: {
    flex: 1,
    fontSize: FontSize.base,
    color: Colors.neutral[700],
    fontWeight: FontWeight.medium,
  },
  paymentMethodTextActive: {
    color: Colors.primary[700],
    fontWeight: FontWeight.semibold,
  },
  paymentButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary[600],
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    marginTop: Spacing.md,
  },
  paymentButtonText: {
    color: '#FFFFFF',
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
  },
});
