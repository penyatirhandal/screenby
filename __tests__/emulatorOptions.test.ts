jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => undefined),
  },
}));

import {buildOptions} from '../src/hooks/useGamePlatforms';
import {isKnownEmulator} from '../src/constants/emulators';

describe('installed emulator options', () => {
  it('includes an emulator installed after the first snapshot', () => {
    const before = [{label: 'PPSSPP', packageName: 'org.ppsspp.ppsspp'}];
    const afterInstall = [
      ...before,
      {label: 'AetherSX2', packageName: 'xyz.aethersx2.android'},
    ];

    expect(
      buildOptions(before).some(
        option => option.packageName === 'xyz.aethersx2.android',
      ),
    ).toBe(false);

    const added = buildOptions(afterInstall).find(
      option => option.packageName === 'xyz.aethersx2.android',
    );
    expect(added).toBeDefined();
    expect(added?.extensions).toContain('iso');
    expect(isKnownEmulator(added?.label ?? '', added?.packageName ?? '')).toBe(
      true,
    );
  });

  it('deduplicates by package and keeps known emulators ahead of other apps', () => {
    const options = buildOptions([
      {label: 'Random ROM app', packageName: 'com.example.viewer'},
      {label: 'PPSSPP', packageName: 'org.ppsspp.ppsspp'},
      {label: 'PPSSPP duplicate', packageName: 'org.ppsspp.ppsspp'},
    ]);

    expect(options).toHaveLength(2);
    expect(options[0].packageName).toBe('org.ppsspp.ppsspp');
    expect(options[1].packageName).toBe('com.example.viewer');
  });
});
