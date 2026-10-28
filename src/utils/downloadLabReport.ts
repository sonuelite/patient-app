import {PermissionsAndroid, Platform} from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {apiClient} from '../network/client';
import type {PatientLabTest, PatientRadiologyTest} from '../network/api';
import {store} from '../store';

export async function downloadLabReport(lab: PatientLabTest): Promise<{name: string; path: string}> {
  if (!lab.can_download) {
    throw new Error('This lab report is not ready for download');
  }
  return downloadPdfReport(lab, 'lab', '1');
}

export function canDownloadRadiologyReport(report: PatientRadiologyTest): boolean {
  return report.approval_status?.toUpperCase() === 'APPROVED' && report.can_download;
}

export async function downloadRadiologyReport(report: PatientRadiologyTest): Promise<{name: string; path: string}> {
  if (!canDownloadRadiologyReport(report)) {
    throw new Error('Only approved radiology reports that are ready can be downloaded');
  }
  const entityId = store.getState().auth.selectedEntityId ?? '1';
  return downloadPdfReport(report, 'radiology', entityId);
}

async function downloadPdfReport(
  report: {type: string; reference_id: number},
  kind: 'lab' | 'radiology',
  entityId: string,
): Promise<{name: string; path: string}> {
  const url = apiClient.getUri({
    url: `/api/v1/patient/${kind}-report/pdf/${encodeURIComponent(report.type)}/${report.reference_id}`,
  });
  const name = `${kind}-report-${report.type.replace(/[^a-zA-Z0-9_-]/g, '_')}-${report.reference_id}-${Date.now()}.pdf`;
  return downloadPdfFile(url, name, entityId, `${kind} report`);
}

export async function downloadLabBill(billId: number, patientId: string | number): Promise<string> {
  return downloadBill(billId, patientId, 'lab');
}

export async function downloadRadiologyBill(billId: number, patientId: string | number): Promise<string> {
  return downloadBill(billId, patientId, 'radiology');
}

// Identify each PDF using bill_id and patient_id from its bills response.
async function downloadBill(
  billId: number,
  patientId: string | number,
  kind: 'lab' | 'radiology',
): Promise<string> {
  if (!Number.isSafeInteger(billId) || billId <= 0 ||
      !Number.isSafeInteger(Number(patientId)) || Number(patientId) <= 0) {
    throw new Error('A valid bill and patient are required to download the bill');
  }
  const url = apiClient.getUri({
    url: `/api/v1/patient/${kind}-bill/${billId}`,
    params: {patient_id: patientId},
  });
  const name = `${kind === 'lab' ? 'Lab' : 'Radiology'}Bill-${billId}.pdf`;
  const result = await downloadPdfFile(url, name, '1', `${kind} bill`);
  // Bills are saved directly; no cached preview is retained.
  await ReactNativeBlobUtil.fs.unlink(result.path).catch(() => undefined);
  return result.name;
}

export async function downloadConsultationReport(
  patientId: string | number,
  visitId: number,
): Promise<{name: string; path: string}> {
  if (
    !Number.isSafeInteger(Number(patientId)) ||
    Number(patientId) <= 0 ||
    !Number.isSafeInteger(visitId) ||
    visitId <= 0
  ) {
    throw new Error('Valid patient ID and visit ID are required');
  }

  const entityId = String(
    store.getState().auth.selectedEntityId ?? '1',
  );

  const url = apiClient.getUri({
    url: `/api/v1/patient/patient-consultation-report/${encodeURIComponent(
      String(patientId),
    )}/${visitId}`,
  });

  const name = `ConsultationReport-${patientId}-${visitId}-${Date.now()}.pdf`;

  return downloadPdfFile(
    url,
    name,
    entityId,
    'consultation report',
  );
}

async function downloadPdfFile(
  url: string,
  name: string,
  entityId: string,
  label: string,
): Promise<{name: string; path: string}> {
  const {accessToken, isLoggedIn} = store.getState().auth;
  if (!isLoggedIn || !accessToken) {
    throw new Error(`Please sign in to download your ${label}`);
  }
  if (Platform.OS === 'android' && Number(Platform.Version) < 29) {
    const permission = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    );
    if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error('Storage permission is required to save the report');
    }
  }

  const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${name}`;
  let keepForPreview = false;
  try {
    const response = await ReactNativeBlobUtil.config({path, timeout: 30000})
      .fetch('GET', url, {
        Authorization: `Bearer ${accessToken}`,
        'x-entity-id': entityId,
        Accept: 'application/pdf',
      });
    if (response.info().status < 200 || response.info().status >= 300) {
      const status = response.info().status;
      let serverMessage = '';
      try {
        const body = await ReactNativeBlobUtil.fs.readFile(path, 'utf8');
        const data: unknown = JSON.parse(body);
        if (data && typeof data === 'object') {
          if ('message' in data && typeof data.message === 'string') {
            serverMessage = data.message;
          } else if ('error' in data && typeof data.error === 'string') {
            serverMessage = data.error;
          }
        }
      } catch {
        // Non-JSON error pages still show the HTTP status below.
      }
      throw new Error(`Unable to download ${label} (HTTP ${status}). ${serverMessage || 'Please try again.'}`);
    }
    // Reject JSON/HTML errors returned with HTTP 200 before saving as a PDF.
    const signaturePath = `${path}.header`;
    try {
      await ReactNativeBlobUtil.fs.slice(path, signaturePath, 0, 5);
      const signature = await ReactNativeBlobUtil.fs.readFile(signaturePath, 'utf8');
      if (signature !== '%PDF-') {
        throw new Error('The server did not return a valid PDF report');
      }
    } finally {
      await ReactNativeBlobUtil.fs.unlink(signaturePath).catch(() => undefined);
    }
    if (Platform.OS === 'android') {
      if (Number(Platform.Version) >= 29) {
        await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
          {name, parentFolder: '', mimeType: 'application/pdf'},
          'Download',
          path,
        );
      } else {
        await ReactNativeBlobUtil.fs.cp(path, `${ReactNativeBlobUtil.fs.dirs.DownloadDir}/${name}`);
      }
    } else {
      await ReactNativeBlobUtil.fs.cp(path, `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${name}`);
    }
    // The caller owns this cached copy until the in-app viewer closes.
    keepForPreview = true;
    return {name, path};
  } finally {
    if (!keepForPreview) {
      await ReactNativeBlobUtil.fs.unlink(path).catch(() => undefined);
    }
  }
}
