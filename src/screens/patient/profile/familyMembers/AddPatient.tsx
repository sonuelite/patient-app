import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  PermissionsAndroid, 
  Platform, 
  ActivityIndicator
} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import React, { useEffect, useState } from 'react';
import {addFamilyMember, editFamilyMember, getAllActiveCountry, getCityByStateId, getStatesByCountryId} from '../../../../network/api';
import {getErrorMessage} from '../../../../utils/apiError';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../../types';
import {
  mapPatientForm,
  PatientForm,
  PatientType,
} from '../../../../utils/patientForm';
import {
  Colors,
  FontSize,
  FontWeight,
  Radius,
  Shadows,
  Spacing,
} from '../../../../constants/theme';
import { Card } from '../../../../components/ui/Card';
import CustomDropdown from '../../../../components/customDropdown/CustomDropdown';
import { Chip, Input } from '../../../../components/input/Input';
import { ScreenHeader } from '../../../../components/screenHeader/ScreenHeader';
import { PatientStateOption } from '../../../../utils/patientStateOptions';
import { PatientCityOption } from '../../../../utils/patientCityOptions';
import { Button } from '../../../../components/ui/Button';
import { useApp } from '../../../../context/AppContext';
import {
  pick,
  types,
  isErrorWithCode,
  errorCodes,
} from '@react-native-documents/picker';
import {
  UserPlus,
  ScanLine,
  CheckCircle,
  Shield,
  FileUp,
  FileText,
   MapPin,
} from 'lucide-react-native';
import { ColorConstants } from '../../../../constants/colorConstants';
import { Fontconstants } from '../../../../constants/fontConstants';
import { scale } from '../../../../utils/scale';
import CustomButton from '../../../../components/customButton/CustomButton';
const GENDERS = ['Male', 'Female', 'Other'] as const;
const TITLE_OPTIONS = ['Mr', 'Ms', 'Mrs'];
const PANEL_OPTIONS = ['Yes', 'No'];
const PATIENT_TYPE_OPTIONS = ['Self', 'Family Member'];

interface Country {
  country_code?: string;
  countryss_id?: number | string;
  countryss_name?: string;
  phone_code?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  filter_status?: string;
}

const AddPatient = ({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'AddPatient'>) => {
  const [patientType, setPatientType] = useState<PatientType>('Self');
  const [forms, setForms] = useState<Record<PatientType, PatientForm>>(() => ({
    Self: mapPatientForm(route.params.patientDetails),
    'Family Member': mapPatientForm(),
  }));
  const form = forms[patientType];
  const update = <K extends keyof PatientForm>(
    key: K,
    value: PatientForm[K],
  ) => {
    setForms(previous => ({
      ...previous,
      [patientType]: { ...previous[patientType], [key]: value },
    }));
  };
  const {
    title,
    firstName,
    lastName,
    dob,
    gender,
    mobile,
    address,
    country,
    countryId,
    state,
    stateId,
    city,
    cityId,
    area,
    pincode,
    phone,
    email,
    panelVal,
    selectedPdf,
    selectedConsentPdf,
  } = form;
  const setTitle = (value: PatientForm['title']) => update('title', value);
  const setFirstName = (value: PatientForm['firstName']) =>
    update('firstName', value);
  const setLastName = (value: PatientForm['lastName']) =>
    update('lastName', value);
  const setDob = (value: PatientForm['dob']) => update('dob', value);
  const setGender = (value: PatientForm['gender']) => update('gender', value);
  const setMobile = (value: PatientForm['mobile']) => update('mobile', value);
  const setAddress = (value: PatientForm['address']) =>
    update('address', value);
  const setCountry = (value: PatientForm['country']) =>
    update('country', value);
  const setCountryId = (value: PatientForm['countryId']) =>
    update('countryId', value);
  const setState = (value: PatientForm['state']) => update('state', value);
  const setStateId = (value: PatientForm['stateId']) =>
    update('stateId', value);
  const setCity = (value: PatientForm['city']) => update('city', value);
  const setCityId = (value: PatientForm['cityId']) => update('cityId', value);
  const setArea = (value: PatientForm['area']) => update('area', value);
  const setPincode = (value: PatientForm['pincode']) =>
    update('pincode', value);
  const setPhone = (value: PatientForm['phone']) => update('phone', value);
  const setEmail = (value: PatientForm['email']) => update('email', value);
  const setPanelVal = (value: PatientForm['panelVal']) =>
    update('panelVal', value);
  const setSelectedPdf = (value: PatientForm['selectedPdf']) =>
    update('selectedPdf', value);
  const setSelectedConsentPdf = (value: PatientForm['selectedConsentPdf']) =>
    update('selectedConsentPdf', value);
  const [countries, setCountries] = useState<Country[]>([]);
  const [countryLoading, setCountryLoading] = useState(false);
  const [countryError, setCountryError] = useState('');
  const [countryRetry, setCountryRetry] = useState(0);
  const [states, setStates] = useState<PatientStateOption[]>([]);
  const [stateLoading, setStateLoading] = useState(false);
  const [stateError, setStateError] = useState('');
  const [stateRetry, setStateRetry] = useState(0);
  const [cities, setCities] = useState<PatientCityOption[]>([]);
  const [cityLoading, setCityLoading] = useState(false);
  const [cityError, setCityError] = useState('');
  const [cityRetry, setCityRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [relationOf, setRelationOf] = useState('');
  const { showToast } = useApp();

  useEffect(() => {
    const controller = new AbortController();
    setCountryLoading(true);
    setCountryError('');
    getAllActiveCountry(controller.signal).then(options => {
      if (!controller.signal.aborted) { setCountries(options); }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) { setCountryError(getErrorMessage(error, 'Unable to load countries')); }
    }).finally(() => {
      if (!controller.signal.aborted) { setCountryLoading(false); }
    });
    return () => controller.abort();
  }, [countryRetry]);

  useEffect(() => {
    const controller = new AbortController();
    setStates([]);
    setStateError('');
    setStateLoading(Boolean(countryId));
    if (countryId) {
      getStatesByCountryId(countryId, controller.signal).then(options => {
        if (!controller.signal.aborted) { setStates(options); }
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) { setStateError(getErrorMessage(error, 'Unable to load states')); }
      }).finally(() => {
        if (!controller.signal.aborted) { setStateLoading(false); }
      });
    }
    return () => controller.abort();
  }, [countryId, patientType, stateRetry]);

  useEffect(() => {
    const controller = new AbortController();

    setCities([]);
    setCityError('');
    setCityLoading(Boolean(stateId));

    if (stateId) {
      getCityByStateId(stateId, controller.signal)
      .then(options => {
        console.log('Selected state ID:', stateId);
        console.log('City options:', options);
        if (controller.signal.aborted) return;

        setCities(
          options.filter(item => item.city_name?.trim())
          .map(item => ({
            id: String(item.city_id),
            name: item.city_name.trim(),
          })),
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCityError(getErrorMessage(error, 'Unable to load cities'));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCityLoading(false);
        }
      });
    }
    return () => controller.abort();
  }, [stateId, patientType, cityRetry]);

  const [locationLoading, setLocationLoading] = useState(false);

const normalize = (value?: string) =>
  (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const findByName = <T extends {name: string}>(
  items: T[],
  name: string,
): T | undefined => {
  const exact = items.find(
    item => normalize(item.name) === normalize(name),
  );

  return exact;
};

const getCurrentLocation = async () => {
  if (locationLoading) return;

  setLocationLoading(true);

  try {
    if (Platform.OS === 'android') {
      const permission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );

      if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
        showToast('Location permission denied', 'error');
        return;
      }
    }

    const coordinates = await new Promise<{
      latitude: number;
      longitude: number;
    }>((resolve, reject) => {
      // Geolocation.getCurrentPosition(
      //   position => resolve(position.coords),
      //   error => reject(error),
      //   {
      //     enableHighAccuracy: true,
      //     timeout: 20000,
      //     maximumAge: 10000,
      //   },
      // );
      Geolocation.getCurrentPosition(
  position => {
    console.log('GPS SUCCESS:', position.coords);
    resolve(position.coords);
  },
  error => {
    console.log('GPS ERROR:', {
      code: error.code,
      message: error.message,
    });
    reject(error);
  },
  {
    enableHighAccuracy: true,
    timeout: 30000,
    maximumAge: 10000,
    showLocationDialog: true,
    forceRequestLocation: true,
  },
);
    });

    const {latitude, longitude} = coordinates;
    console.log('Current Coordinates:', {
  latitude,
  longitude,
});

const url =
  `https://nominatim.openstreetmap.org/reverse` +
  `?format=jsonv2` +
  `&lat=${latitude}` +
  `&lon=${longitude}` +
  `&addressdetails=1` +
  `&zoom=18`;

console.log('Reverse geocoding request started');

const response = await fetch(url, {
  method: 'GET',
  headers: {
    Accept: 'application/json',
    'User-Agent': 'ZynoHIMS-PatientApp/1.0 (contact: support@your-real-domain.com)',
  },
});

const responseText = await response.text();

console.log('GEOCODING STATUS:', response.status);
console.log('GEOCODING RESPONSE:', responseText);

if (!response.ok) {
  throw new Error(
    `Reverse geocoding failed with HTTP ${response.status}`,
  );
}

const result = JSON.parse(responseText);
    console.log('Location API Response:', JSON.stringify(result, null, 2));
    const location = result.address || {};

    const countryName = location.country || '';
    const stateName = location.state || '';
    const cityName =
      location.city ||
      location.town ||
      location.village ||
      location.municipality ||
      '';
    const areaName =
      location.suburb ||
      location.neighbourhood ||
      location.residential ||
      location.city_district ||
      '';

    const fullAddress = result.display_name || '';

    // Match country against your backend country list.
    const countryOptions =
      countries.length > 0
        ? countries
        : await getAllActiveCountry();

    const matchedCountry = countryOptions.find(
      item =>
        normalize(item.countryss_name) === normalize(countryName),
    );

    let matchedStateId = '';
    let matchedCityId = '';

    if (matchedCountry?.countryss_id) {
      const countryKey = String(matchedCountry.countryss_id);

      const stateOptions = await getStatesByCountryId(countryKey);

      const matchedState = findByName(stateOptions, stateName);

      if (matchedState) {
        matchedStateId = String(matchedState.id);

        const cityOptions = await getCityByStateId(matchedStateId);

        const matchedCity = cityOptions.find(
          item =>
            normalize(item.city_name) === normalize(cityName),
        );

        if (matchedCity) {
          matchedCityId = String(matchedCity.city_id);
        }
      }
    }

    console.log('Matched Location IDs:', {
  countryId: matchedCountry?.countryss_id,
  stateId: matchedStateId,
  cityId: matchedCityId,
});
    // Update the active Self / Family Member form together.
    setForms(previous => ({
      ...previous,
      [patientType]: {
        ...previous[patientType],
        address: fullAddress,
        country: countryName,
        countryId: matchedCountry
          ? String(matchedCountry.countryss_id)
          : '',
        state: stateName,
        stateId: matchedStateId,
        city: cityName,
        cityId: matchedCityId,
        area: areaName,
        pincode: location.postcode || '',
      },
    }));

    showToast(
      matchedCountry && matchedStateId && matchedCityId
        ? 'Address filled successfully'
        : 'Location found. Please verify country, state and city.',
      'success',
    );
} catch (error: any) {
  console.log('LOCATION ERROR CODE:', error?.code);
  console.log('LOCATION ERROR MESSAGE:', error?.message);
  console.log('FULL LOCATION ERROR:', error);

  showToast(
    error?.message || 'Unable to get current location',
    'error',
  );
} finally {
    setLocationLoading(false);
  }
};

  const handlePdfUpload = async () => {
    try {
      const [file] = await pick({
        type: [types.pdf],
        allowMultiSelection: false,
      });

      console.log('Selected PDF:', file);

      setSelectedPdf({
        uri: file.uri,
        name: file.name,
        type: file.type,
        size: file.size,
      });

      showToast('PDF selected successfully', 'success');
    } catch (error) {
      if (
        isErrorWithCode(error) &&
        error.code === errorCodes.OPERATION_CANCELED
      ) {
        console.log('PDF selection cancelled');
        return;
      }

      console.log('PDF Picker Error:', error);
      showToast('Failed to select PDF', 'error');
    }
  };

  const handleConsentUpload = async () => {
    try {
      const [file] = await pick({
        type: [types.pdf],
        allowMultiSelection: false,
      });

      console.log('Selected Consent PDF:', file);

      setSelectedConsentPdf({
        uri: file.uri,
        name: file.name,
        type: file.type,
        size: file.size,
      });

      showToast('Consent PDF selected successfully', 'success');
    } catch (error) {
      if (
        isErrorWithCode(error) &&
        error.code === errorCodes.OPERATION_CANCELED
      ) {
        console.log('Consent PDF selection cancelled');
        return;
      }

      console.log('Consent PDF Picker Error:', error);
      showToast('Failed to select consent PDF', 'error');
    }
  };
  const addPatientHandler = async() => {
    // const payload = { patientType, ...form };
    // // Preserve the existing submission stub until an add-patient endpoint is provided.
    // console.log('Add Patient button pressed', payload);
      if (saving) return;

  // Use the actual parent ID supplied to this screen.
  // const parentPatientId = route.params.patientDetails?.id;
  const patientId = route.params.patientDetails?.patient_id ?? route.params.patientDetails?.id;
  const parentPatientId = patientId;

  // if (!parentPatientId) {
  //   showToast('Parent patient ID is missing', 'error');
  //   return;
  // }
  if (!patientId) {
  showToast('Patient ID is missing', 'error');
  return;
}
if (!parentPatientId) {
  showToast('Parent patient ID is missing', 'error');
  return;
}

if (patientType === 'Family Member' && !relationOf.trim()) {
  showToast('Please enter the relation', 'error');
  return;
}

    const data = new FormData();

    if (patientType === 'Family Member') {
  data.append('parentPatientId', String(parentPatientId));
  data.append('relationOf', relationOf.trim());
} else {
  data.append('patientId', String(parentPatientId));
}

  // data.append('parentPatientId', String(parentPatientId));
  // data.append('patientId', String(patientId));
  // data.append('patientType', patientType);
  data.append('title', form.title);
  data.append('firstName', form.firstName.trim());
  data.append('lastName', form.lastName.trim());
  data.append('dob', form.dob);
  data.append('gender', form.gender);
  data.append('phone', form.mobile.trim());
  if (patientType === 'Self' && route.params.patientDetails.email != null) {
    data.append('email', route.params.patientDetails.email.trim());
  }
  data.append('emergencyContacts', JSON.stringify(
    form.phone.trim() || form.email.trim()
      ? [{phone: form.phone.trim(), email: form.email.trim(), is_primary: true}]
      : [],
  ));
  data.append('address', form.address);
  data.append('countryId', String(form.countryId));
  data.append('stateId', String(form.stateId));
  data.append('cityId', String(form.cityId));
  data.append('area', form.area);
  data.append('pincode', form.pincode);
  
    if (form.selectedPdf) {
    data.append('panel_pdf', {
      uri: form.selectedPdf.uri,
      name: form.selectedPdf.name,
      type: form.selectedPdf.type || 'application/pdf',
    } as any);
  }
    if (form.selectedConsentPdf) {
    data.append('consent_pdf', {
      uri: form.selectedConsentPdf.uri,
      name: form.selectedConsentPdf.name,
      type: form.selectedConsentPdf.type || 'application/pdf',
    } as any);
  }
    try {
    setSaving(true);
    // const result = await editFamilyMember(data);
    const result =
  patientType === 'Family Member'
    ? await addFamilyMember(data)
    : await editFamilyMember(data);
    console.log('AddPatient response->',result);
    // showToast(result.message || 'Family member updated', 'success');
    showToast(
  result.message ||
    (patientType === 'Family Member'
      ? 'Family member added successfully'
      : 'Patient updated successfully'),
  'success',
);
    navigation.popTo('FamilyMembers');
  } catch (error) {
    console.log('AddPatient error->',error);
    showToast(getErrorMessage(error, 'Unable to update member'), 'error');
  } finally {
    setSaving(false);
  }
  };
  return (
    <View style={styles.container}>
      <ScreenHeader title="Add Patient" showBack />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Patient Type */}
        <Text style={styles.sectionTitle}>Patient Type</Text>
        <Card style={styles.formCard}>
          <CustomDropdown
            label="Patient Type *"
            value={patientType}
            options={PATIENT_TYPE_OPTIONS}
            placeholder="Select title"
            onSelect={value => {
              if (value === 'Self' || value === 'Family Member') {
                setPatientType(value);
              }
            }}
          />
          {patientType === 'Family Member' && (
            <Input
              label="Relation Of *"
              value={relationOf}
              onChangeText={setRelationOf}
              placeholder="e.g. Son, Daughter, Spouse"
            />
          )}
        </Card>
        {/* Personal Information */}

        <Text style={styles.sectionTitle}>Personal Information</Text>

        <Card style={styles.formCard}>
          <CustomDropdown
            label="Title *"
            value={title}
            options={TITLE_OPTIONS}
            placeholder="Select title"
            onSelect={setTitle}
          />

          <Input
            label="First Name *"
            value={firstName}
            onChangeText={setFirstName}
            placeholder="Enter first name"
          />

          <Input
            label="Last Name *"
            value={lastName}
            onChangeText={setLastName}
            placeholder="Enter last name"
          />

          <Input
            label="Date of Birth (YYYY-MM-DD) *"
            value={dob}
            onChangeText={setDob}
            placeholder="e.g. 1990-05-12"
          />

          <Text style={styles.fieldLabel}>Gender</Text>

          <View style={styles.chipRow}>
            {GENDERS.map(item => (
              <Chip
                key={item}
                label={item}
                selected={gender === item}
                onPress={() => setGender(item)}
              />
            ))}
          </View>

          <Input
            label="Phone Number *"
            value={mobile}
            onChangeText={setMobile}
            placeholder="+91 XXXXX XXXXX"
            keyboardType="phone-pad"
          />
        </Card>

        {/* Address */}

<Text style={styles.sectionTitle}>Address</Text>

<Card style={styles.formCard}>
  <TouchableOpacity
    style={styles.locationButton}
    onPress={getCurrentLocation}
    disabled={locationLoading || saving}
    activeOpacity={0.8}>
    {locationLoading ? (
      <ActivityIndicator size="small" color="#2563EB" />
    ) : (
      <MapPin size={20} color="#2563EB" />
    )}

    <Text style={styles.locationButtonText}>
      {locationLoading
        ? 'Fetching current location...'
        : 'Use Current Location'}
    </Text>
  </TouchableOpacity>

  <Input
    label="Address"
    value={address}
    onChangeText={setAddress}
    placeholder="Street address"
    multiline
  />

          {/* COUNTRY DROPDOWN */}

          <CustomDropdown
            label="Country *"
            value={countryId || String(countries.find(item => item.countryss_name === country)?.countryss_id ?? country)}
            options={countries.map(item => ({label: item.countryss_name || '', value: String(item.countryss_id)}))}
            disabled={saving}
            placeholder={countryLoading ? 'Loading countries...' : 'Select country'}
            onSelect={id => {
              const selected = countries.find(item => String(item.countryss_id) === id);
              if (!selected) { return; }
              setCountry(selected.countryss_name || '');
              setCountryId(id);
              if (id !== countryId) {
                setState(''); setStateId(''); setStates([]);
                setCity(''); setCityId(''); setCities([]);
              }
            }}
          />
          {countryLoading && <Text>Loading countries...</Text>}
          {!countryLoading && (!!countryError || countries.length === 0) && <View>
            <Text accessibilityRole="alert">{countryError || 'No countries available'}</Text>
            <Button label="Retry loading countries" onPress={() => setCountryRetry(value => value + 1)} />
          </View>}

          <CustomDropdown
            label="State *"
            value={stateId || states.find(item => item.name === state)?.id || state}
            options={states.map(item => ({label: item.name, value: item.id}))}
            disabled={!countryId || stateLoading || saving}
            placeholder={!countryId ? 'Select country first' : stateLoading ? 'Loading states...' : stateError ? 'Unable to load states' : states.length ? 'Select state' : 'No states found'}
            onSelect={id => {
              const selected = states.find(item => item.id === id);
              if (!selected) { return; }
              setState(selected.name);
              setStateId(selected.id);
              if (id !== stateId) {
                setCity(''); setCityId(''); setCities([]);
              }
            }}
          />
          {!!stateError && (
            <View>
              <Text accessibilityRole="alert">{stateError}</Text>
              <Button
                label="Retry loading states"
                onPress={() => setStateRetry(value => value + 1)}
              />
            </View>
          )}

          {/* {
          cities.length === 0 ? 
          (
            <Input
              label="City *"
              value={city}
              placeholder="Enter city"
              onChangeText={value => {
                setCity(value);
                setCityId('');
              }}
            />
          ) : 
          (
            <CustomDropdown
              label="City *"
              value={city}
              options={cities.map(item => item.name)}
              disabled={!stateId || cityLoading || cities.length === 0}
              placeholder={
                !stateId
                  ? 'Select state first'
                  : cityLoading
                  ? 'Loading cities...'
                  : cityError
                  ? 'Unable to load cities'
                  : cities.length === 0
                  ? 'No cities found'
                  : 'Select city'
              }
              onSelect={selectedName => {
                const selectedCity = cities.find(
                  item => item.name === selectedName,
                );
                setCity(selectedCity?.name || '');
                setCityId(selectedCity?.id || '');
              }}
            />
          )
          } */}
          <CustomDropdown 
            label="City *"
            value={cityId || cities.find(item => item.name === city)?.id || ''}
            options={cities.map(item => ({
              label: item.name,
              value: item.id,
            }))}
            disabled={!stateId || cityLoading || saving}
            placeholder={
              !stateId
                ? 'Select state first'
                : cityLoading
                ? 'Loading cities...'
                : cityError
                ? 'Unable to load cities'
                : cities.length
                 ? 'Select city'
                 : 'No cities found'
            }
            onSelect={id => {
              const selected = cities.find(item => item.id === id);
              if (!selected) return;

              setCity(selected.name);
              setCityId(selected.id);
            }}
          />
          {!!cityError && (
            <View>
              <Text accessibilityRole="alert">{cityError}</Text>
              <Button
                label="Retry loading cities"
                onPress={() => setCityRetry(value => value + 1)}
              />
            </View>
          )}

          <Input
            label="Area"
            value={area}
            onChangeText={setArea}
            placeholder="Area"
          />

          <Input
            label="Pincode"
            value={pincode}
            onChangeText={setPincode}
            placeholder="Pincode"
            keyboardType="numeric"
          />
        </Card>
        {/* Emergency contact */}

        <Text style={styles.sectionTitle}>Emergency contact</Text>

        <Card style={styles.formCard}>
          {/* <Input
            label="Phone *"
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 XXXXX XXXXX"
            keyboardType="phone-pad"
          /> */}
          <Input
            label="Phone *"
            value={phone}
            onChangeText={text => {
              const numericValue = text.replace(/[^0-9]/g, '');

              if (numericValue.length <= 10) {
                setPhone(numericValue);
              }
            }}
            placeholder="Enter 10-digit phone number"
            keyboardType="phone-pad"
          />

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="patient@email.com"
            keyboardType="email-address"
          />
        </Card>

        {/* Billing And Panel Details */}

        <Text style={styles.sectionTitle}>Billing And Panel Details</Text>

        <Card style={styles.formCard}>
          <CustomDropdown
            label="Panel Required"
            value={panelVal}
            options={PANEL_OPTIONS}
            placeholder="Select "
            onSelect={setPanelVal}
          />

          {/* {panelVal === 'Yes' && (
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handlePdfUpload}
            >
              <FileUp size={20} color={Colors.primary[500]} />
              <Text style={styles.uploadPdfTxt}>Upload PDF</Text>
            </TouchableOpacity>
          )} */}
          {panelVal === 'Yes' && (
            <>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={handlePdfUpload}
                activeOpacity={0.7}
              >
                <FileUp size={20} color={Colors.primary[500]} />

                <Text style={styles.uploadPdfTxt}>
                  {selectedPdf ? 'Change PDF' : 'Upload PDF'}
                </Text>
              </TouchableOpacity>

              {selectedPdf && (
                <View style={styles.selectedPdfContainer}>
                  <FileText size={18} color={Colors.success[600]} />

                  <View style={styles.pdfInfo}>
                    <Text style={styles.pdfName} numberOfLines={1}>
                      {selectedPdf.name}
                    </Text>

                    {selectedPdf.size != null && (
                      <Text style={styles.pdfSize}>
                        {(selectedPdf.size / 1024 / 1024).toFixed(2)} MB
                      </Text>
                    )}
                  </View>
                </View>
              )}
            </>
          )}
        </Card>

        {/* Consent Details */}
        <Text style={styles.sectionTitle}>Consent Details</Text>

        <Card style={styles.formCard}>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleConsentUpload}
            activeOpacity={0.7}
          >
            <FileUp size={20} color={Colors.primary[500]} />

            <Text style={styles.uploadPdfTxt}>
              {selectedConsentPdf ? 'Change Consent' : 'Upload Consent'}
            </Text>
          </TouchableOpacity>

          {selectedConsentPdf && (
            <View style={styles.selectedPdfContainer}>
              <FileText size={18} color={Colors.success[600]} />

              <View style={styles.pdfInfo}>
                <Text style={styles.pdfName} numberOfLines={1}>
                  {selectedConsentPdf.name}
                </Text>

                {selectedConsentPdf.size != null && (
                  <Text style={styles.pdfSize}>
                    {(selectedConsentPdf.size / 1024 / 1024).toFixed(2)} MB
                  </Text>
                )}
              </View>
            </View>
          )}
        </Card>
        <CustomButton
          title="Submit"
          onPress={addPatientHandler}
          disable={saving}
          topHeight={30}
          bgColor={ColorConstants.BTNCOLOR}
          fontsize={14}
          fontfamily={Fontconstants.SEMIBOLD}
          bordRadius={scale(12)}
        />
      </ScrollView>
    </View>
  );
};

export default AddPatient;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.neutral[50],
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    padding: Spacing.base,
    paddingBottom: 100,
  },

  modeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },

  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md + 2,
    borderRadius: Radius.md,
    backgroundColor: Colors.neutral[0],
    borderWidth: 1.5,
    borderColor: Colors.neutral[200],
    ...Shadows.sm,
  },

  modeBtnActive: {
    borderColor: Colors.primary[500],
    backgroundColor: Colors.primary[50],
  },

  modeText: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.medium,
    color: Colors.neutral[500],
  },

  modeTextActive: {
    color: Colors.primary[700],
    fontWeight: FontWeight.semibold,
  },

  abhaCard: {
    marginBottom: Spacing.md,
  },

  abhaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },

  abhaHeaderText: {
    flex: 1,
  },

  abhaTitle: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[900],
  },

  abhaSub: {
    fontSize: FontSize.xs,
    color: Colors.neutral[400],
    marginTop: 2,
  },

  verifiedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.success[50],
    borderRadius: Radius.sm,
    padding: Spacing.sm + 2,
    marginBottom: Spacing.md,
  },

  verifiedText: {
    fontSize: FontSize.sm,
    color: Colors.success[700],
    fontWeight: FontWeight.semibold,
  },

  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.neutral[700],
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },

  formCard: {
    marginBottom: Spacing.md,
  },

  fieldLabel: {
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
  uploadButton: {
    borderColor: Colors.primary[500],
    borderWidth: 1.5,
    flexDirection: 'row',
    paddingHorizontal: Spacing.xs,
    alignSelf: 'flex-start',
    // width: scale(110),
  },
  uploadPdfTxt: {
    color: Colors.primary[500],
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  selectedPdfContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.success[50],
    gap: Spacing.sm,
  },

  pdfInfo: {
    flex: 1,
  },

  pdfName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.neutral[800],
  },

  pdfSize: {
    fontSize: FontSize.xs,
    color: Colors.neutral[500],
    marginTop: 2,
  },
  locationButton: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  borderWidth: 1,
  borderColor: '#2563EB',
  backgroundColor: '#EFF6FF',
  borderRadius: 10,
  paddingVertical: 13,
  marginBottom: 16,
},

locationButtonText: {
  fontSize: 14,
  fontWeight: '600',
  color: '#2563EB',
},
});
