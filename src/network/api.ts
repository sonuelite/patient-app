import {apiClient, publicClient} from './client';
import type {PatientLoginResponse} from '../types/auth';
import type {PatientDetails, PatientDetailsResponse} from '../types/patientDetails';
export {apiClient} from './client';
import {normalizePatientStates, PatientStateOption} from '../utils/patientStateOptions';
import axios from 'axios';

export interface RadiologyCatalogTest {
  id: number;
  test_code: string;
  test_name: string;
  test_category: number;
  body_part: string;
  modality: string;
  contrast_required: boolean;
  hsn_code: number | null;
  price: number;
  outsourced: boolean;
  hospital_name: string;
  external_lab_name: string | null;
  status: string;
}

export async function getAllRadiologyTests(signal?: AbortSignal): Promise<RadiologyCatalogTest[]> {
  const response = await apiClient.get<{
    success: boolean; message?: string; count: number; data: RadiologyCatalogTest[];
  }>('/api/v1/patient/all-radiology-tests', {
    headers: {'x-entity-id': '1'},
    signal,
  });
  if (response.data.success !== true || !Array.isArray(response.data.data)) {
    throw new Error(response.data.message || 'Unable to load radiology tests');
  }
  return response.data.data;
}

export interface DirectPatientRadiologyOrderInput {
  patient_id: number;
  radiology_tests: {test_id: number}[];
  payment_mode: 'COD';
  order_date: string;
}

export async function createDirectPatientRadiologyOrder(input: DirectPatientRadiologyOrderInput) {
  const response = await apiClient.post<{success: boolean; message?: string}>(
    '/api/v1/patient/createDirectPatientRadiologyOrder',
    input,
    {headers: {'x-entity-id': '1', 'Content-Type': 'application/json'}},
  );
  if (response.data?.success !== true) {
    throw new Error(response.data?.message || 'Unable to create radiology order');
  }
  return response.data;
}

export interface LabCatalogTest {
  id: number;
  test_code: string;
  test_name: string;
  test_category: number;
  sample_type: string;
  method: string;
  normal_range: string | null;
  unit: string | null;
  price: number;
  outsourced: boolean;
  hospital_name: string;
  external_lab_name: string | null;
  container_type: string;
  reporting_time: string | null;
  patient_instructions: string | null;
  profile_package: boolean;
}

export async function getAllLabTests(signal?: AbortSignal): Promise<LabCatalogTest[]> {
  const response = await apiClient.get<{
    success: boolean; message?: string; count: number; data: LabCatalogTest[];
  }>('/api/v1/patient/all-lab-tests', {
    headers: {'x-entity-id': '1'},
    signal,
  });
  if (response.data.success !== true || !Array.isArray(response.data.data)) {
    throw new Error(response.data.message || 'Unable to load lab tests');
  }
  return response.data.data;
}

export interface DirectPatientLabOrderInput {
  patient_id: number;
  laboratory_tests: {test_id: number}[];
  payment_mode: 'COD';
  order_date: string;
}

export interface PatientLabBill {
  bill_id: number;
  bill_no: string;
  order_id: number;
  order_no: string;
  patient_id: number;
  total_amount: string;
  discount: string;
  tax_amount: string;
  net_amount: string;
  paid_amount: string;
  remaining_amount: string;
  payment_status: string;
  payment_mode: string;
  remarks: string | null;
  bill_date: string;
  order_status: string;
}

export async function getPatientLabBills(
  patientId: string | number,
  signal?: AbortSignal,
): Promise<PatientLabBill[]> {
  const response = await apiClient.get<{
    success: boolean; message?: string; count: number; data: PatientLabBill[];
  }>('/api/v1/patient/lab-bills', {
    params: {patient_id: patientId},
    headers: {'x-entity-id': '1'},
    signal,
  });
  if (response.data.success !== true || !Array.isArray(response.data.data)) {
    throw new Error(response.data.message || 'Unable to load bills');
  }
  return response.data.data;
}

// Radiology bills use the same invoice fields as laboratory bills.
export type PatientRadiologyBill = PatientLabBill;

export async function getPatientRadiologyBills(
  patientId: string | number,
  signal?: AbortSignal,
): Promise<PatientRadiologyBill[]> {
  const response = await apiClient.get<{
    success: boolean; message?: string; count: number; data: PatientRadiologyBill[];
  }>('/api/v1/patient/radiology-bills', {
    params: {patient_id: patientId},
    headers: {'x-entity-id': '1'},
    signal,
  });
  if (response.data.success !== true || !Array.isArray(response.data.data)) {
    throw new Error(response.data.message || 'Unable to load radiology bills');
  }
  return response.data.data;
}

export async function createDirectPatientLabOrder(input: DirectPatientLabOrderInput) {
  const response = await apiClient.post<{success: boolean; message?: string}>(
    '/api/v1/patient/createDirectPatientLabOrder',
    input,
    {headers: {'x-entity-id': '1', 'Content-Type': 'application/json'}},
  );
  if (response.data?.success !== true) {
    throw new Error(response.data?.message || 'Unable to create lab order');
  }
  return response.data;
}

export interface PatientLabTest {
  type: string;
  reference_id: number;
  laboratory_id: number;
  test_name: string;
  sample_type: string;
  test_status: string;
  priority: string;
  ordered_at: string;
  sample_status: string;
  collected_at: string | null;
  received_at: string | null;
  approval_status: string | null;
  approved_at: string | null;
  approval_signature: string | null;
  emergency_referral_id: number | null;
  source_label: string;
  download_status: string;
  can_download: boolean;
  download_url: string | null;
}

// export async function getPatientLabTests(
//   patientId: string | number,
//   startDate: string,
//   endDate: string,
//   signal?: AbortSignal,
// ): Promise<PatientLabTest[]> {
//   const response = await apiClient.get<{
//     success: boolean;
//     message?: string;
//     count: number;
//     data: PatientLabTest[];
//   }>('/api/v1/patient/patient-lab-tests', {
//     params: {patient_id: patientId, start_date: startDate, end_date: endDate},
//     headers: {'x-entity-id': '1'},
//     signal,
//   });
//   if (response.data.success !== true || !Array.isArray(response.data.data)) {
//     throw new Error(response.data.message || 'Unable to load lab reports');
//   }
//   return response.data.data;
// }

export async function getPatientLabTests(
  patientId: string | number,
  startDate?: string,
  endDate?: string,
  signal?: AbortSignal,
): Promise<PatientLabTest[]> {
  const params: Record<string, string | number> = {
    patient_id: patientId,
  };

  if (startDate && endDate) {
    params.start_date = startDate;
    params.end_date = endDate;
  }

  const response = await apiClient.get<{
    success: boolean;
    message?: string;
    count: number;
    data: PatientLabTest[];
  }>('/api/v1/patient/patient-lab-tests', {
    params,
    headers: {'x-entity-id': '1'},
    signal,
  });

  if (
    response.data.success !== true ||
    !Array.isArray(response.data.data)
  ) {
    throw new Error(
      response.data.message || 'Unable to load lab reports',
    );
  }

  return response.data.data;
}

export interface PatientRadiologyTest {
  type: string;
  reference_id: number;
  radiology_id: number;
  test_name: string;
  modality: string;
  outsourced: number;
  external_lab_name: string | null;
  test_status: string;
  priority: string;
  ordered_at: string;
  approval_status: string | null;
  approved_at: string | null;
  approval_signature: string | null;
  report_id: number | null;
  findings: string | null;
  impression: string | null;
  image_url: string | null;
  video_url: string | null;
  dicom_urls: string | string[] | null;
  report_created_at: string | null;
  emergency_referral_id: number | null;
  source_label: string;
  dicom_files: unknown[];
  download_status: string;
  can_download: boolean;
  download_url: string | null;
}

export async function getPatientRadiologyTests(
  patientId: string | number,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
): Promise<PatientRadiologyTest[]> {

  const params: Record<string, string | number> = {
    patient_id: patientId,
  };

  if (startDate && endDate) {
    params.start_date = startDate;
    params.end_date = endDate;
  }

  const response = await apiClient.get<{
    success: boolean; message?: string; count: number; data: PatientRadiologyTest[];
  }>('/api/v1/patient/patient-radiology-tests', {
    // params: {patient_id: patientId, start_date: startDate, end_date: endDate},
    params,
    headers: {'x-entity-id': '1'},
    signal,
  });
  if (response.data.success !== true || !Array.isArray(response.data.data)) {
    throw new Error(response.data.message || 'Unable to load radiology reports');
  }
  return response.data.data;
}

export interface PatientVitals {
  id: number;
  patient_id: number;
  systolic?: number | null;
  diastolic?: number | null;
  map?: number | null;
  pulse?: number | null;
  temperature?: number | null;
  temperature_unit?: string | null;
  spo2?: number | null;
  respiratoryRate?: number | null;
  height?: number | null;
  weight?: number | null;
  bmi?: number | null;
  bmi_class?: string | null;
  o2_therapy?: string | null;
  vitals_updated_at?: string | null;
  is_deleted?: boolean;
}

// export async function getPatientVitals(
//   patientId: string | number,
//   signal?: AbortSignal,
// ): Promise<PatientVitals | null> {
//   const response = await apiClient.get<{
//     success: boolean; message?: string; data: PatientVitals | null;
//   }>('/api/v1/patient/getpatientvitals', {
//     params: {patient_id: patientId},
//     headers: {'x-entity-id': '1'},
//     signal,
//   });
//   console.log(
//   'Vitals raw response:',
//   JSON.stringify(response.data, null, 2),
// );

// console.log('Vitals validation:', {
//   requestedPatientId: patientId,
//   isArray: Array.isArray(response.data.data),
//   returnedPatientId: response.data.data?.patient_id,
// });
//   if (response.data.success !== true) {
//     throw new Error(response.data.message || 'Unable to load patient vitals');
//   }
//   const vital = response.data.data;
//   if (vital == null) { return null; }
//   if (typeof vital !== 'object' || Array.isArray(vital) ||
//       String(vital.patient_id) !== String(patientId)) {
//     throw new Error('Invalid patient vitals response');
//   }
//   return vital.is_deleted ? null : vital;
// }

export async function getPatientVitals(
  patientId: string | number,
  signal?: AbortSignal,
): Promise<PatientVitals | null> {
  const response = await apiClient.get<{
    success: boolean;
    message?: string;
    latest_date?: string;
    count?: number;
    data: PatientVitals[];
  }>('/api/v1/patient/getpatientvitals', {
    params: {patient_id: patientId},
    headers: {'x-entity-id': '1'},
    signal,
  });

  const result = response.data;

  if (result.success !== true) {
    throw new Error(result.message || 'Unable to load patient vitals');
  }

  if (!Array.isArray(result.data)) {
    throw new Error('Invalid patient vitals response');
  }

  // No vitals recorded.
  if (result.data.length === 0) {
    return null;
  }

  // Validate records before displaying patient data.
  if (
    result.data.some(
      vital =>
        !vital ||
        typeof vital !== 'object' ||
        String(vital.patient_id) !== String(patientId),
    )
  ) {
    throw new Error('Invalid patient vitals response');
  }

  return result.data.find(vital => !vital.is_deleted) ?? null;
}

export async function getStatesByCountryId(
  countryId: string | number, signal?: AbortSignal,
): Promise<PatientStateOption[]> {
  const response = await apiClient.get(
    '/api/v1/patient/getStatesByCountryId/' + encodeURIComponent(countryId),
    {headers: {'x-entity-id': '1'}, signal, timeout: 15000},
  );
  if (response.data?.success === false ||
      (response.data?.code !== undefined && response.data.code !== 200)) {
    throw new Error(response.data.message || 'Unable to load states');
  }
  return normalizePatientStates(response.data);
}

export interface CountryOption {
  countryss_id: number | string;
  countryss_name: string;
}

export async function getAllActiveCountry(signal?: AbortSignal): Promise<CountryOption[]> {
  const response = await apiClient.get<{
    success?: boolean; code?: number; message?: string; data?: CountryOption[];
  }>('/api/v1/patient/getAllActiveCountry', {
    headers: {'x-entity-id': '1'}, signal, timeout: 15000,
  });
  if (response.data.success === false ||
      (response.data.code !== undefined && response.data.code !== 200) ||
      !Array.isArray(response.data.data)) {
    throw new Error(response.data.message || 'Unable to load countries');
  }
  return response.data.data;
}

export interface CityOption {
  city_id: number | string;
  city_name: string;
}

export async function getCityByStateId(
  stateId: string | number,
  signal?: AbortSignal,
): Promise<CityOption[]> {
  const response = await apiClient.get<{
    success?: boolean;
    code?: number;
    message?: string;
    data?: CityOption[];
  }>(
    `/api/v1/patient/getCityByStateId/${encodeURIComponent(String(stateId))}`,
    {
      headers: {'x-entity-id': '1'},
      signal,
      timeout: 15000,
    },
  );
  if (
    response.data.success === false ||
    (response.data.code !== undefined && response.data.code !== 200) || 
    !Array.isArray(response.data.data)
  ) {
    throw new Error(response.data.message || 'Unable to load cities');
  }
  return response.data.data;
}

type UploadFile = {
  uri: string;
  name: string;
  type: string;
};

export type EditFamilyMemberPayload = {
  // parentPatientId: string | number;
  patientId: string | number;
  title: string;
  firstName: string;
  lastName: string;
  dob: string;
  age: string | number;
  gender: string;
  maritalStatus: string;
  bloodGroup: string;
  idProofType: string;
  idProofNo: string;
  relationOf: string;
  relationName: string;
  relationPhone: string;
  phone: string;
  email: string;
  address: string;
  countryId: string | number;
  stateId: string | number;
  cityId: string | number;
  area: string;
  pincode: string;
  canShareData: 'Yes' | 'No';
  membershipId: string;
  patientType: string;
  typeReference: string;
  panelType: string;
  panel: string;
  policyNo: string;
  trusteeStaff: string;
  photo?: UploadFile | null;
  panel_pdf?: UploadFile | null;
  consent_pdf?: UploadFile | null;
};

// export async function editFamilyMember(
//   formData: FormData
// ) {
//   // const formData = new FormData();

//   // for (const [key, value] of Object.entries(payload)) {
//   //   if (value == null) continue;

//   //   if (key === 'photo' || key === 'panel_pdf' || key === 'consent_pdf') {
//   //     formData.append(key, value as UploadFile);
//   //   } else {
//   //     formData.append(key, String(value));
//   //   }
//   // }

//   const response = await apiClient.put(
//     '/api/v1/patient/editFamilyMember',
//     formData,
//     {
//       headers: {
//         'x-entity-id': '1',
//         'Content-Type': 'multipart/form-data',
//       },
//     },
//   );
// console.log('editFamilyMember response:', response.data);
//   if (response.data?.success === false) {
//     throw new Error(response.data.message || 'Unable to update family member');
//   }
//   return response.data;
// }


export async function editFamilyMember(formData: FormData) {
  try {
    const response = await apiClient.put(
      '/api/v1/patient/editFamilyMember',
      formData,
      {
        headers: {
          'x-entity-id': '1',
          'Content-Type': 'multipart/form-data',
        },
      },
    );

    console.log('Edit family member response:', response.data);

    if (response.data?.success === false) {
      throw new Error(
        response.data.message || 'Unable to update family member',
      );
    }

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.log('Edit family member HTTP status:', error.response?.status);
      console.log('Edit family member error response:', error.response?.data);
    } else {
      console.log('Edit family member error:', error);
    }

    throw error;
  }
}


export async function getPatientDetails(
  patientId: number,
  signal?: AbortSignal,
): Promise<PatientDetails> {
  const response = await apiClient.get<PatientDetailsResponse>(
    '/api/v1/patient/getPatientDetails', {params: {id: patientId}, signal},
  );
  const {success, data, message, error} = response.data;
  if (success !== true || !data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(message || error || 'Unable to load patient details');
  }
  return data;
}

export interface PayAppointmentData {
  billingId: string;
  amountPaid: number;
  paymentMode: string;
  paymentDetails: string;
}

export async function payAppointment(data: PayAppointmentData): Promise<void> {
  const response = await apiClient.post<{success: boolean; message?: string}>(
    '/api/v1/patient/payAppointment', data,
  );
  if (response.data.success !== true) {
    throw new Error(response.data.message || 'Unable to pay for appointment');
  }
}

export interface BookAppointmentData {
  patientId: number;
  department: number;
  doctor: {employee_id: number};
  appointmentDate: string;
  // appointmentTime: string;
  slot_id: number;
  appointmentType: string;
  bookingFor: string;
  bookingSource: 'App';
  purposeOfVisit: string;
  charges: number;
  discountPercent: number;
  paidAmount: number;
  remarks: string;
}

export interface BookedAppointment {
  appointment_id: number;
  patient_id: number;
  patient_name: string;
  bookingFor: string;
  appointmentDate: string;
  appointmentTime: string;
  token_no: number;
  bill_no: string;
  netAmount: number;
  status: string;
  booked_by: string;
}

export async function bookAppointment(data: BookAppointmentData): Promise<BookedAppointment> {
  const response = await apiClient.post<{
    success: boolean;
    message?: string;
    data: BookedAppointment;
  }>('/api/v1/patient/bookAppointment', data);
  if (!response.data.success || !response.data.data?.appointment_id) {
    throw new Error(response.data.message || 'Unable to book appointment');
  }
  return response.data.data;
}

export interface DoctorTimeSlot {
  id: number;
  start: string;
  end: string;
  label: string;
  days: string[];
}
export interface PatientDoctor {
  about?: string | null;
  available_days?: string[] | null;
  employee_photo?: string | null;
  experience?: number | string | null;
  hospital_name?: string | null;
  entity_name?: string | null;
  languages?: string[] | null;
  qualification?: string | null;
  // time_slots?: Record<string, unknown>[] | null;
  time_slots?: DoctorTimeSlot[] | null;
  full_name: string;
  employee_official_email: string | null;
  employee_code: string;
  fee: string | number | null;
  contact_number: string | null;
  employee_id: number;
  country_code: string | null;
  emp_personal_email: string | null;
  department_id: number | null;
  status: string;
  dept_id: number | null;
  department_name: string;
}

export async function getAllDoctors(
  entityId: string | number,
  signal?: AbortSignal,
): Promise<PatientDoctor[]> {
  const response = await apiClient.get<{
    success: boolean;
    code: number;
    message?: string;
    data: PatientDoctor[];
  }>('/api/v1/patient/getAllDoctors', {
    params: {entity_id: entityId},
    signal,
  });
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error(response.data.message || 'Unable to load doctors');
  }
  return response.data.data;
}

export interface RelatedPatient {
  patient_id: number;
  uuid: string;
  uhid: string;
  first_name: string;
  last_name: string;
  gender: string;
  photo: string | null;
  relation_of: string;
  parent_patient_id: number | null;
  is_main_patient: boolean;
  email: string | null;
  phone: string | null;
  status: string;
}

interface RelatedPatientsResponse {
  success: boolean;
  message?: string;
  data: RelatedPatient[];
}

export async function getAllRelatedPatients(
  patientId: number,
  signal?: AbortSignal,
): Promise<RelatedPatient[]> {
  const response = await apiClient.get<RelatedPatientsResponse>(
    `/api/v1/patient/getAllRelatedPatients/${patientId}`,
    {signal},
  );
  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error(response.data.message || 'Unable to load family members');
  }
  return response.data.data;
}

// export interface AddFamilyMemberData {
//   parentPatientId: number;
//   firstName: string;
//   lastName: string;
//   dob: string;
//   gender: 'Male' | 'Female' | 'Other';
//   relationOf: string;
// }

// export interface AddFamilyMemberResponse {
//   success?: boolean;
//   message?: string;
//   data?: unknown;
// }

// export async function addFamilyMember(
//   data: AddFamilyMemberData,
// ): Promise<AddFamilyMemberResponse> {
//   const formData = new FormData();
//   formData.append('parentPatientId', String(data.parentPatientId));
//   formData.append('firstName', data.firstName.trim());
//   formData.append('lastName', data.lastName.trim());
//   formData.append('dob', data.dob.trim());
//   formData.append('gender', data.gender);
//   formData.append('relationOf', data.relationOf.trim());

//   const response = await apiClient.post<AddFamilyMemberResponse>(
//     '/api/v1/patient/addFamilyMember', formData,
//     {headers: {'Content-Type': 'multipart/form-data'}},
//   );
//   if (response.data.success === false) {
//     throw new Error(response.data.message || 'Unable to add family member');
//   }
//   return response.data;
// }

export async function addFamilyMember(formData: FormData) {
  // Includes emergencyContacts as a JSON array supplied by AddPatient.
  const response = await apiClient.post(
    '/api/v1/patient/addFamilyMember',
    formData,
    {
      headers: {
        'x-entity-id': '1',
        'Content-Type': 'multipart/form-data',
      },
    },
  );

  if (response.data?.success === false) {
    throw new Error(response.data.message || 'Unable to add family member');
  }

  return response.data;
}

// ==============================
// Register Patient
// ==============================

export interface RegisterPatientData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  password: string;
  photo?: {
    uri: string;
    type: string;
    name: string;
  };
}

export const registerPatient = async (
  data: RegisterPatientData,
  entityId?: string,
) : Promise<PatientLoginResponse> => {
  const formData = new FormData();

  formData.append('firstName', data.firstName);
  formData.append('lastName', data.lastName);
  formData.append('phone', data.phone);
  formData.append('email', data.email);
  formData.append('gender', data.gender);
  formData.append('dob', data.dob);
  formData.append('password', data.password);

  if (data.photo) {
    formData.append(
      'photo',
      {
        uri: data.photo.uri,
        type: data.photo.type,
        name: data.photo.name,
      },
    );
  }

  const response = await publicClient.post<PatientLoginResponse>(
    '/api/v1/patient/register_patient',
    formData,
    {
      headers: {
        ...(entityId ? {'x-entity-id': entityId} : {}),
        'Content-Type': 'multipart/form-data',
      },
      timeout: 30000,
    },
  );

  return response.data;
};

// ==============================
// Patient Sign In
// ==============================

export interface PatientSigninData {
  email: string;
  password: string;
}

export type PatientSigninResponse = PatientLoginResponse;

export const patientSignin = async (
  data: PatientSigninData,
) => {
  const response = await publicClient.post<PatientSigninResponse>(
    '/api/v1/patient/patientSignin',
    data,
    {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    },
  );

  return response.data;
};

// ==============================
// Verify Patient Phone
// ==============================

export interface VerifyPatientPhoneData {
  phone: string;
}

export interface VerifyPatientPhoneResponse {
  success: boolean;
  message?: string;
  isValid?: boolean;
  data?: { phone?: string };
}

export const verifyPatientPhone = async (
  data: VerifyPatientPhoneData,
): Promise<VerifyPatientPhoneResponse> => {
  const response =
    await publicClient.post<VerifyPatientPhoneResponse>(
      '/api/v1/patient/verifyPhone',
      data,
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      },
    );

  return response.data;
};

export interface VerifyOtpData {
  phone: string;
  otp: string;
}

export type VerifyOtpResponse = PatientLoginResponse;

export const verifyPatientOtp = async (
  data: VerifyOtpData,
): Promise<VerifyOtpResponse> => {
  const response = await publicClient.post<VerifyOtpResponse>(
    '/api/v1/patient/verifyOtp',
    data,
    {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    },
  );

  return response.data;
};

export const getMyAppointments = async (
  patientId: number | string,
  signal?: AbortSignal,
) => {
  const response = await apiClient.get(
    '/api/v1/patient/getMyAppointments',
    {
      params: {
        patient_id: patientId,
      },
      signal,
    },
  );

  const result = response.data;

  if (
    result?.success === false ||
    (result?.code !== undefined && result.code !== 200)
  ) {
    throw new Error(
      result?.message || 'Unable to fetch appointments',
    );
  }

  if (!Array.isArray(result?.data)) {
    throw new Error('Invalid appointments response');
  }

  return result.data;
};

export interface ForgotPasswordResponse {
  success?: boolean;
  message?: string;
}

export const forgotPatientPassword = async (
  email: string,
): Promise<ForgotPasswordResponse> => {
  const response = await publicClient.post<ForgotPasswordResponse>(
    '/api/v1/patient/forgotPassword',
    {email},
    {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    },
  );

  if (response.data?.success === false) {
    throw new Error(
      response.data.message || 'Unable to send OTP',
    );
  }

  return response.data;
};

export interface ResetPatientPasswordData {
  email: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ResetPatientPasswordResponse {
  success?: boolean;
  message?: string;
}

export const resetPatientPassword = async (
  data: ResetPatientPasswordData,
): Promise<ResetPatientPasswordResponse> => {
  const response =
    await publicClient.post<ResetPatientPasswordResponse>(
      '/api/v1/patient/resetPassword',
      data,
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      },
    );

  if (response.data?.success === false) {
    throw new Error(
      response.data.message || 'Unable to reset password',
    );
  }

  return response.data;
};

export type PatientConsultationVisit = {
  visit_index: number;
  visit_id: number;
  visit_date: string;
  visit_type: string;
  doctor_name: string;
  department_name: string;
  token_no: number;
  consultation_status: string;
  pdf_url: string;
  chief_complaints: {
    chief_complaint: string;
    history_of_present_illness: string;
    past_medical_surgical_history: string;
    medication_history: string;
    allergies: string;
    personal_family_history: string;
    primary_diagnosis: string;
    icd10_code: string;
    secondary_differential_diagnoses: string;
    physical_examination: {
      general_appearance: string;
      cardiovascular: string;
      respiratory: string;
      gastrointestinal: string;
      central_nervous: string;
      musculoskeletal_skin: string;
    };
  };
  plan_of_care: {
    management_goals: string;
    dietary_lifestyle_advice: string;
    follow_up_schedule: string;
    specialty_referral: string;
    follow_ups: unknown[];
    referrals: unknown[];
  };
  prescriptions: Array<{
    prescription_id: number;
    rx_number: string;
    additional_notes: string;
    doctor_name: string;
    createdAt: string;
    medicines: Array<{
      medicine_name: string;
      dosage_form: string;
      dosage: string;
      frequency: string;
      duration: string;
      route: string;
      instructions: string;
      quantity: number;
    }>;
  }>;
  total_medicines_count: number;
  diagnostic_orders_and_panic_values: {
    orders: Array<{
      order_id: number;
      order_no: string;
      order_date: string;
      total_amount: string;
      payment_status: string;
      tests: Array<{
        test_name: string;
        test_type: string;
        priority: string;
        status: string;
        method: string;
      }>;
    }>;
    total_orders_count: number;
    panic_values: unknown[];
    has_panic_values: boolean;
    all_lab_results: unknown[];
  };
  doctor_signature: string | null;
};
export async function getPatientVisitHistory(
  patientId: string,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
): Promise<PatientConsultationVisit[]> {
  const {data} = await apiClient.get<{
    success: boolean;
    message?: string;
    visits: PatientConsultationVisit[];
  }>(
    `/api/v1/patient/patient-visit-history-report/${encodeURIComponent(
      patientId,
    )}`,
    {params: {startDate, endDate}, signal},
  );
  if (!data.success || !Array.isArray(data.visits)) {
    throw new Error(data.message || 'Unable to load consultations');
  }
  return data.visits;
}


// export const registerPatientByVoice = async (

//   paragraph: string,
//   accessToken: string,
// ) => {
//   const response = await axios.post(
//     'https://aihims.zynotechnologies.com/mobile/register-patient',
//     {
//       paragraph,
//     },
//     {
//       headers: {
//         Accept: 'application/json',
//         'Content-Type': 'application/json',
//         Authorization: `Bearer ${accessToken}`,
//       },
//     },
//   );

//   return response.data;
// };

export const registerPatientByVoice = async (paragraph: string) => {
  const response = await axios.post(
    'https://aihims.zynotechnologies.com/mobile/register-patient',
    {
      paragraph,
    },
    {
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    },
  );

  return response.data;
};

export interface PatientPredictionResponse {
  success: boolean;
  message: string;

  patient: {
    patient_id: number;
    uhid: string;
    first_name: string;
    last_name: string;
    gender: string;
    date_of_birth: string;
  };

  vitals: {
    latest: {
      date: string | null;
      count: number;
      data: Record<string, unknown>[];
    };
    previous: {
      date: string | null;
      count: number;
      data: Record<string, unknown>[];
    };
    history: Record<string, unknown>[];
  };

  laboratory: {
    count: number;
    data: Record<string, unknown>[];
  };

  radiology: {
    count: number;
    data: Record<string, unknown>[];
  };
}

export async function getPatientPrediction(
  patientId: string | number,
  signal?: AbortSignal,
): Promise<PatientPredictionResponse> {
  const response = await apiClient.get<PatientPredictionResponse>(
    '/api/v1/patient/getpatientprediction',
    {
      params: {
        patient_id: patientId,
      },
      headers: {
        'x-entity-id': '1',
      },
      signal,
    },
  );

  const result = response.data;

  if (result.success !== true) {
    throw new Error(
      result.message || 'Unable to fetch patient prediction data',
    );
  }

  if (
    !result.patient ||
    String(result.patient.patient_id) !== String(patientId)
  ) {
    throw new Error('Invalid patient prediction data');
  }

  return result;
}

export interface SymptomAnalysis {
  urgency_level: string;
  headline?: string;
  overall_summary: string;
  recommendations: Array<{
    action: string;
    priority?: string;
    timeframe?: string;
    reason?: string;
  }>;
  disclaimer: string;
}

export async function analyzePatientHealth(
  prediction: PatientPredictionResponse,
): Promise<SymptomAnalysis> {
  const {data} = await apiClient.post<SymptomAnalysis>(
    'https://aihims.zynotechnologies.com/mobile/patient/symptom-analysis',
    prediction,
    {timeout: 120000},
  );
  if (
    !data || typeof data.urgency_level !== 'string' ||
    typeof data.overall_summary !== 'string' ||
    !Array.isArray(data.recommendations) || typeof data.disclaimer !== 'string' ||
    !data.recommendations.every(item => item && typeof item.action === 'string')
  ) {
    throw new Error('Invalid health analysis response');
  }
  return data;
}
