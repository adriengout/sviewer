const mockGet = jest.fn();
jest.mock('@superset-ui/core', () => ({ SupersetClient: { get: (...a: unknown[]) => mockGet(...a) } }));

import { dashboardIdFromUrl, labelColorsLoader, loadDashboardLabelColors } from '../../src/superset/dashboardColors';

test.each([
  ['/superset/dashboard/12/', '12'],
  ['/superset/dashboard/clea-sau/', 'clea-sau'],
  ['/explore/', null],
])('dashboard id of %s', (path, id) => {
  expect(dashboardIdFromUrl(path)).toBe(id);
});

test('label_colors only, labels trimmed, one request per dashboard', async () => {
  mockGet.mockResolvedValue({ json: { result: { json_metadata: JSON.stringify({
    label_colors: { ' Forêt ': '#2ca02c', x: 3 }, shared_label_colors: { Prairie: '#bcbd22' },
  }) } } });
  const a = await loadDashboardLabelColors('7');
  await loadDashboardLabelColors('7');
  expect([...a]).toEqual([['Forêt', '#2ca02c']]);
  expect(mockGet).toHaveBeenCalledTimes(1);
  expect(mockGet).toHaveBeenCalledWith({ endpoint: '/api/v1/dashboard/7' });
});

test('no access or bad metadata: no colours', async () => {
  mockGet.mockRejectedValueOnce(new Error('403'));
  expect((await loadDashboardLabelColors('8')).size).toBe(0);
  mockGet.mockResolvedValueOnce({ json: { result: { json_metadata: '{bad' } } });
  expect((await loadDashboardLabelColors('9')).size).toBe(0);
});

test('stable loader per dashboard', () => {
  expect(labelColorsLoader('1')).toBe(labelColorsLoader('1'));
  expect(labelColorsLoader('1')).not.toBe(labelColorsLoader('2'));
});
