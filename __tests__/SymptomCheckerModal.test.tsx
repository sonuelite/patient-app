import React from 'react';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import {TouchableOpacity} from 'react-native';
import SymptomCheckerModal from '../src/components/symptomChecker/SymptomCheckerModal';

jest.mock('lucide-react-native', () => ({
  Glasses: () => null, X: () => null, HeartPulse: () => null,
  FlaskConical: () => null, ScanLine: () => null, Sparkles: () => null,
  Info: () => null,
}));

test('shows the returned analysis in place of the form', async () => {
  const onAnalyze = jest.fn().mockResolvedValue({
    urgency_level: 'EMERGENCY',
    overall_summary: 'Summary of findings',
    recommendations: [{action: 'Seek care', reason: 'Needs review'}],
    disclaimer: 'Consult a clinician',
  });
  let root!: ReactTestRenderer;
  await act(async () => {
    root = create(<SymptomCheckerModal visible onClose={() => {}} onAnalyze={onAnalyze} />);
  });
  const button = root.root.findAllByType(TouchableOpacity).find(node =>
    node.findAllByProps({children: 'Analyze Health Data'}).length > 0,
  );
  expect(button).toBeDefined();
  await act(async () => { await button!.props.onPress(); });
  expect(onAnalyze).toHaveBeenCalledTimes(1);
  expect(root.root.findAllByProps({children: 'EMERGENCY'}).length).toBeGreaterThan(0);
  expect(root.root.findAllByProps({children: 'Summary of findings'}).length).toBeGreaterThan(0);
  expect(root.root.findAllByProps({children: 'Seek care'}).length).toBeGreaterThan(0);
  expect(root.root.findAllByProps({children: 'Consult a clinician'}).length).toBeGreaterThan(0);
  expect(root.root.findAllByProps({children: 'Health Data Sources'})).toHaveLength(0);
});
