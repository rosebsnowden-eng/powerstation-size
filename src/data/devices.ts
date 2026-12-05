/**
 * Device power library.
 *
 * Every entry carries a source_type and, where the figure comes from a
 * manufacturer or standards body, a source_url. Values marked "estimated"
 * are engineering ranges used to seed the calculator, NOT measurements.
 *
 * Compliance rule (docs/04-compliance.md, Gate B):
 * CPAP configurations stay as separate entries. A dry machine, a humidifier,
 * and a humidifier with a heated tube are not one default.
 */

export type SourceType = 'official' | 'standards' | 'estimated';

export interface Device {
  id: string;
  label: string;
  /** Typical continuous draw in watts. */
  typical_w: number;
  /** Surge / inrush watts, where the device has a motor or compressor. */
  surge_w: number | null;
  /** Fraction of the time the device actually draws power in an hour (0-1). */
  duty_cycle: number;
  /** Default hours per day the user is likely to want it running. */
  default_hours: number;
  source_type: SourceType;
  source_url: string | null;
  note?: string;
  /** Groups the device in the picker UI. */
  group: 'medical' | 'cooling' | 'comms' | 'lighting' | 'entertainment' | 'kitchen' | 'tools';
  /**
   * When true, the calculator offers an AC/DC toggle. DC uses the DC
   * conversion efficiency and is left out of inverter surge.
   */
  dcCapable?: boolean;
  /**
   * Path used when this device is added from the picker.
   * Omitted means AC. Published scenario rows do not read this field, so they
   * stay on the inverter path and existing share links keep their numbers.
   * The portable 12V fridge is the exception: the preset is a 12V device, so
   * adding that chip starts on DC. CPAP, phone, and laptop can use a DC or
   * USB-C port, but they start on AC until the reader switches the row.
   */
  defaultPowerPath?: 'ac' | 'dc';
}

export const devices: Device[] = [
  {
    id: 'cpap-no-humidifier',
    label: 'ResMed AirSense 10 or 11 (humidifier off)',
    typical_w: 7,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 8,
    source_type: 'official',
    source_url:
      'https://www.resmed-healthcare.de/wp-content/uploads/2025/10/1018528r11_Uebers_Stromverbrauch-Geraete_RDE_PDF-1.pdf',
    note: 'ResMed lab table: 7 Wh per hour for AirSense 10 and AirSense 11 AutoSet/Elite without a humidifier. Other makers and settings differ. ResMed says to measure with a power meter when conditions change.',
    group: 'medical',
    dcCapable: true,
  },
  {
    id: 'airsense-11-humidifier',
    label: 'ResMed AirSense 11 (HumidAir 11 on)',
    typical_w: 19,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 8,
    source_type: 'official',
    source_url:
      'https://www.resmed-healthcare.de/wp-content/uploads/2025/10/1018528r11_Uebers_Stromverbrauch-Geraete_RDE_PDF-1.pdf',
    note: 'ResMed lab table: 19 Wh per hour for AirSense 11 with HumidAir 11 and no heated tube. AirSense 10 with HumidAir is 22. Not a prescription to change settings.',
    group: 'medical',
    dcCapable: true,
  },
  {
    id: 'cpap-humidifier',
    label: 'ResMed AirSense 11 (HumidAir 11 and ClimateLineAir 11)',
    typical_w: 55,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 8,
    source_type: 'official',
    source_url:
      'https://www.resmed-healthcare.de/wp-content/uploads/2025/10/1018528r11_Uebers_Stromverbrauch-Geraete_RDE_PDF-1.pdf',
    note: 'ResMed lab table: 55 Wh per hour for AirSense 11 with HumidAir 11 and ClimateLineAir 11. This is the whole machine, not an add-on. AirSense 10 with humidifier and heated tube is 34 in the same table.',
    group: 'medical',
    dcCapable: true,
  },
  {
    id: 'airsense-10-humidifier',
    label: 'ResMed AirSense 10 (HumidAir on)',
    typical_w: 22,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 8,
    source_type: 'official',
    source_url:
      'https://www.resmed-healthcare.de/wp-content/uploads/2025/10/1018528r11_Uebers_Stromverbrauch-Geraete_RDE_PDF-1.pdf',
    note: 'ResMed lab table: 22 Wh per hour for AirSense 10 with HumidAir and no heated tube. AirSense 11 with HumidAir 11 is 19.',
    group: 'medical',
    dcCapable: true,
  },
  {
    id: 'airsense-10-heated-tube',
    label: 'ResMed AirSense 10 (HumidAir and ClimateLineAir)',
    typical_w: 34,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 8,
    source_type: 'official',
    source_url:
      'https://www.resmed-healthcare.de/wp-content/uploads/2025/10/1018528r11_Uebers_Stromverbrauch-Geraete_RDE_PDF-1.pdf',
    note: 'ResMed lab table: 34 Wh per hour for AirSense 10 with HumidAir and ClimateLineAir. AirSense 11 with humidifier and heated tube is 55 in the same table.',
    group: 'medical',
    dcCapable: true,
  },
  {
    id: 'fridge-home',
    label: 'Home refrigerator (full size)',
    typical_w: 150,
    surge_w: 1200,
    duty_cycle: 0.35,
    default_hours: 8,
    source_type: 'estimated',
    source_url: null,
    note: 'The compressor cycles, so average draw is far below the nameplate. Startup is the hard part.',
    group: 'cooling',
  },
  {
    id: 'fridge-portable',
    label: 'Portable 12V fridge (van, camping)',
    typical_w: 55,
    surge_w: 500,
    duty_cycle: 0.4,
    default_hours: 12,
    source_type: 'estimated',
    source_url: null,
    note: 'Compressor startup can spike to several hundred watts for a fraction of a second.',
    group: 'cooling',
    dcCapable: true,
    defaultPowerPath: 'dc',
  },
  {
    id: 'freezer-chest',
    label: 'Chest freezer',
    typical_w: 200,
    surge_w: 1400,
    duty_cycle: 0.3,
    default_hours: 8,
    source_type: 'estimated',
    source_url: null,
    group: 'cooling',
  },
  {
    id: 'wifi-router',
    label: 'Wi-Fi router / modem',
    typical_w: 12,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 8,
    source_type: 'estimated',
    source_url: null,
    group: 'comms',
  },
  {
    id: 'phone-charge',
    label: 'Phone charge',
    typical_w: 12,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 2,
    source_type: 'estimated',
    source_url: null,
    note: 'Roughly 10-20 Wh per full charge. Editing the hours is a rough stand-in for charges per day.',
    group: 'comms',
    dcCapable: true,
  },
  {
    id: 'laptop',
    label: 'Laptop',
    typical_w: 60,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 4,
    source_type: 'estimated',
    source_url: null,
    note: 'Charging while working draws the high end. A charged laptop running only draws 15-30 W.',
    group: 'comms',
    dcCapable: true,
  },
  {
    id: 'led-light',
    label: 'LED lamp',
    typical_w: 9,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 5,
    source_type: 'estimated',
    source_url: null,
    group: 'lighting',
  },
  {
    id: 'tv',
    label: 'Television',
    typical_w: 100,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 4,
    source_type: 'estimated',
    source_url: null,
    note: 'Large OLED panels run higher than the 60-100 W of a typical LCD.',
    group: 'entertainment',
  },
  {
    id: 'microwave',
    label: 'Microwave',
    typical_w: 1000,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 0.5,
    source_type: 'estimated',
    source_url: null,
    note: 'Cooking times are short, so hours here are usually well under 1.',
    group: 'kitchen',
  },
  {
    id: 'coffee-maker',
    label: 'Drip coffee maker',
    typical_w: 900,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 0.3,
    source_type: 'estimated',
    source_url: null,
    group: 'kitchen',
  },
  {
    id: 'space-heater',
    label: 'Space heater',
    typical_w: 1500,
    surge_w: null,
    duty_cycle: 0.5,
    default_hours: 4,
    source_type: 'estimated',
    source_url: null,
    note: 'Resistive heaters are the single fastest way to drain a battery. Most mid-size stations cannot run one for long.',
    group: 'tools',
  },
  {
    id: 'power-tool',
    label: 'Circular saw / power tool',
    typical_w: 1200,
    surge_w: 2400,
    duty_cycle: 0.3,
    default_hours: 1,
    source_type: 'estimated',
    source_url: null,
    note: 'Motor startup is the constraint, not the running draw.',
    group: 'tools',
  },
  {
    id: 'starlink-mini',
    label: 'Starlink Mini (AC input, range midpoint)',
    typical_w: 30,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 12,
    source_type: 'official',
    source_url: 'https://starlink.com/public-files/specification_sheet_mini.pdf',
    note: '30 W is the midpoint of the spec sheet average, 25 to 40 W, not a single published typical. The Help Center lists 20 to 40 W average and 15 W idle. Both documents say these are AC-input figures. No DC draw and no peak watts are published.',
    group: 'comms',
    dcCapable: true,
  },
  {
    id: 'starlink-standard',
    label: 'Starlink Standard 4 / 4 X (AC input, range midpoint)',
    typical_w: 85,
    surge_w: null,
    duty_cycle: 1,
    default_hours: 12,
    source_type: 'official',
    source_url: 'https://starlink.com/public-files/specification_sheet_standard.pdf',
    note: '85 W is the midpoint of the Standard 4 X spec sheet average, 75 to 100 W. The Help Center uses the same 75 to 100 W band for Standard 4, Standard 4 X, and Enterprise, and lists 20 W idle. Standard Actuated is a different band (50 to 75 W). These are AC-input averages. A separate DC-DC supply exists; Starlink does not publish a DC-side average for the kit.',
    group: 'comms',
  },
  {
    id: 'liberty-elv250',
    label: 'Liberty ELV250 sump pump, 115 V (nameplate, while running)',
    typical_w: 598,
    surge_w: 920,
    duty_cycle: 1,
    default_hours: 1,
    source_type: 'official',
    source_url: 'https://www.libertypumps.com/wholesale/wp-content/uploads/sites/3/ELV-Series_EN.pdf',
    note: 'Liberty ELV-series sheet, row EV250, 1/3 hp, 115 V: 5.2 A full load times 115 V, and 8 A locked rotor times 115 V. That product is volt-amps from the nameplate, not a measured wattage. The sheet does not say how many minutes per hour the pump runs.',
    group: 'tools',
  },
];

export const deviceGroups: { id: Device['group']; label: string }[] = [
  { id: 'medical', label: 'Medical' },
  { id: 'cooling', label: 'Cooling' },
  { id: 'comms', label: 'Comms and computing' },
  { id: 'lighting', label: 'Lighting' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'tools', label: 'Tools and heat' },
];
