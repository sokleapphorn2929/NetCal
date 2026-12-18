const SCENARIOS_BILINGUAL = [
  {
    id: 'ticket-poe-drop',
    code: 'INC-1042',
    severity: 'critical',
    reportedBy: 'Maya Lin (Finance Manager)',
    topologySummary:
      'Core-SW1 ==[1G Fiber]==> Access-SW-F2 (120W PoE+ Switch) ---> 3x Wi-Fi 6 APs + 4x PTZ IR Cameras',
    title: {
      en: 'Finance Wi-Fi Drops & Cameras Rebooting',
      km: 'Wi-Fi ផ្នែកហិរញ្ញវត្ថុដាច់ និងកាមេរ៉ាសុវត្ថិភាពចេះតែចាប់ផ្តើមឡើងវិញ',
    },
    osiLayer: {
      en: 'Layer 1 — Physical / PoE Power',
      km: 'ស្រទាប់ទី ១ (Layer 1) — រូបវន្ត / ថាមពល PoE',
    },
    userSymptom: {
      en: '“Finance Wi-Fi feels completely dead every time it gets dark outside, and two hallway security cameras keep clicking and rebooting.”',
      km: '«រាល់ពេលមេឃងងឹត Wi-Fi នៅផ្នែកហិរញ្ញវត្ថុតែងតែដាច់ស្ទើរតែទាំងស្រុង ហើយកាមេរ៉ាសុវត្ថិភាពនៅតាមផ្លូវដើរពីរគ្រឿងឮសំឡេងក្លិកៗ និងចាប់ផ្តើមឡើងវិញជាបន្តបន្ទាប់។»',
    },
    hint: {
      en: 'Compare the switch total PoE budget (120W) against peak power draw when camera IR illuminators turn on at dusk.',
      km: 'សូមប្រៀបធៀបថាមពល PoE សរុបរបស់ Switch (120W) ជាមួយនឹងថាមពលប្រើប្រាស់ខ្ពស់បំផុត នៅពេលអំពូល IR របស់កាមេរ៉ាបើកដំណើរការនៅពេលល្ងាច។',
    },
    evidenceSteps: [
      {
        id: 'poe-status',
        layerLabel: { en: 'L1 • PoE Power Inline', km: 'L1 • ស្ថានភាពថាមពល PoE' },
        commandOrCheck: 'show power inline',
        summary: {
          en: 'Inspect per-port PoE allocation and remaining switch wattage.',
          km: 'ពិនិត្យការបែងចែកថាមពល PoE តាមរន្ធនីមួយៗ និងវ៉ាត់ដែលនៅសល់របស់ Switch។',
        },
        isKeyClue: true,
        output: `Module   Available     Used     Remaining
------   ---------     ----     ---------
1        120.0 W       118.4 W  1.6 W

Interface  Admin  Oper     Power(W)  Device              Class
---------  -----  ----     --------  ------              -----
Gi1/0/1    auto   on       18.5      AP-FIN-01           4
Gi1/0/2    auto   on       18.5      AP-FIN-02           4
Gi1/0/3    auto   power-deny 0.0     AP-FIN-03           4
Gi1/0/4    auto   on       24.0      CAM-HALL-01 (IR)    4
Gi1/0/5    auto   on       24.0      CAM-HALL-02 (IR)    4
Gi1/0/6    auto   on       24.0      CAM-HALL-03 (IR)    4
Gi1/0/7    auto   err-disable 0.0    CAM-HALL-04 (IR)    4`,
      },
      {
        id: 'syslog-check',
        layerLabel: { en: 'L1 • Switch Syslog', km: 'L1 • កំណត់ហេតុ Switch (Syslog)' },
        commandOrCheck: 'show logging | include ILPOWER',
        summary: {
          en: 'Check switch logs for power-denial or port-flap events.',
          km: 'ពិនិត្យកំណត់ហេតុ Switch រកសារបដិសេធថាមពល ឬការដាច់រន្ធភ្ជាប់។',
        },
        isKeyClue: true,
        output: `%ILPOWER-5-IEEE_DISCONNECT: Interface Gi1/0/3: PD removed
%ILPOWER-3-CONTROLLER_PORT_ERR: Interface Gi1/0/7: Power budget exceeded
%ILPOWER-5-POWER_DENIED: Interface Gi1/0/3: inline power denied (1.6W remaining, 18.5W requested)`,
      },
      {
        id: 'cable-test',
        layerLabel: { en: 'L1 • Cable Diagnostics', km: 'L1 • តេស្តខ្សែបណ្តាញ' },
        commandOrCheck: 'test cable-diagnostics tdr interface Gi1/0/3',
        summary: {
          en: 'Verify Cat6 cabling integrity on affected AP port.',
          km: 'ផ្ទៀងផ្ទាត់គុណភាពខ្សែ Cat6 នៅលើរន្ធរបស់ AP ដែលមានបញ្ហា។',
        },
        isKeyClue: false,
        output: `Interface  Speed   Local Pair  Pair Length  Status
---------  -----   ----------  -----------  ------
Gi1/0/3    auto    Pair A      34 m         Normal
                   Pair B      34 m         Normal
                   Pair C      34 m         Normal
                   Pair D      34 m         Normal`,
      },
      {
        id: 'dhcp-check',
        layerLabel: { en: 'L3 • DHCP Scope', km: 'L3 • ស្ថានភាព DHCP Pool' },
        commandOrCheck: 'show ip dhcp pool FINANCE-WIFI',
        summary: {
          en: 'Confirm Finance Wi-Fi DHCP pool still has free leases.',
          km: 'ផ្ទៀងផ្ទាត់ថា DHCP Pool សម្រាប់ Finance Wi-Fi នៅមានអាសយដ្ឋាន IP ទំនេរ។',
        },
        isKeyClue: false,
        output: `Pool FINANCE-WIFI : 10.20.30.0/24
  Leased addresses: 42 / 240
  Utilization: 17.5% — Healthy`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-poe',
        correct: true,
        label: {
          en: 'Layer 1 PoE power budget exhaustion (120W switch overloaded when camera IR LEDs engage)',
          km: 'អស់ថាមពល PoE នៅស្រទាប់ទី ១ (Switch 120W លើសបន្ទុក នៅពេលអំពូល IR កាមេរ៉ាបើកដំណើរការ)',
        },
      },
      {
        id: 'rc-cable',
        correct: false,
        label: {
          en: 'Damaged Cat6 cable pair on Gi1/0/3 causing Ethernet link flaps',
          km: 'ខ្សែ Cat6 នៅរន្ធ Gi1/0/3 ខូចគូខ្សែ ធ្វើឱ្យតំណភ្ជាប់ Ethernet ដាច់បើកៗ',
        },
      },
      {
        id: 'rc-dhcp',
        correct: false,
        label: {
          en: 'Exhausted DHCP scope on the Finance Wi-Fi VLAN',
          km: 'អស់អាសយដ្ឋាន IP ក្នុង DHCP Scope សម្រាប់ VLAN របស់ Finance Wi-Fi',
        },
      },
      {
        id: 'rc-vlan',
        correct: false,
        label: {
          en: 'Missing VLAN tag on the fiber uplink to Core-SW1',
          km: 'បាត់ការកំណត់ VLAN Tag នៅលើខ្សែ Fiber Uplink ទៅកាន់ Core-SW1',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-upgrade',
        correct: true,
        label: {
          en: 'Upgrade to a 240W/370W PoE+ switch (or offload cameras to a dedicated PoE switch / midspan injector)',
          km: 'ប្តូរទៅប្រើ Switch PoE+ 240W ឬ 370W (ឬបំបែកកាមេរ៉ាទៅ Switch PoE ផ្សេង / ប្រើ PoE Injector)',
        },
      },
      {
        id: 'rem-reterminate',
        correct: false,
        label: {
          en: 'Re-terminate the RJ45 patch cord on Gi1/0/3',
          km: 'ចុចក្បាល RJ45 នៅលើខ្សែរន្ធ Gi1/0/3 ឡើងវិញ',
        },
      },
      {
        id: 'rem-expand-dhcp',
        correct: false,
        label: {
          en: 'Expand the FINANCE-WIFI subnet from /24 to /23',
          km: 'ពង្រីកបណ្តាញរង FINANCE-WIFI ពី /24 ទៅ /23',
        },
      },
      {
        id: 'rem-dns',
        correct: false,
        label: {
          en: 'Change the wireless controller DNS server to 8.8.8.8',
          km: 'ប្តូរ DNS Server លើ Wireless Controller ទៅ 8.8.8.8',
        },
      },
    ],
    debrief: {
      systematicOrder: {
        en: [
          'Layer 1 First: Always check physical link state and PoE inline power before blaming Wi-Fi or DHCP.',
          'Correlate Symptoms with Time: "When it gets dark" points directly to camera IR LEDs increasing wattage draw.',
          'Verify Cabling & Upper Layers: TDR cable test and DHCP pool check ruled out bad wiring and IP exhaustion.',
        ],
        km: [
          'ចាប់ផ្តើមពីស្រទាប់ទី ១៖ ត្រូវពិនិត្យស្ថានភាពតំណភ្ជាប់រូបវន្ត និងថាមពល PoE មុននឹងសន្និដ្ឋានថាខូច Wi-Fi ឬ DHCP។',
          'ផ្សារភ្ជាប់រោគសញ្ញានឹងពេលវេលា៖ ពាក្យថា «ពេលមេឃងងឹត» បង្ហាញច្បាស់ពីអំពូល IR កាមេរ៉ាដែលទាញភ្លើងបន្ថែម។',
          'ផ្ទៀងផ្ទាត់ខ្សែ និងស្រទាប់ខាងលើ៖ តេស្ត TDR និង DHCP Pool បញ្ជាក់ថាខ្សែល្អ និងមិនមែនអស់ IP ទេ។',
        ],
      },
      keyClues: {
        en: [
          'show power inline showed 118.4W / 120.0W used and ports Gi1/0/3 & Gi1/0/7 in power-deny / err-disable.',
          'Syslog %ILPOWER-5-POWER_DENIED confirmed the switch actively refused power to lower-priority ports.',
        ],
        km: [
          'ពាក្យបញ្ជា show power inline បង្ហាញថាប្រើអស់ 118.4W / 120.0W ហើយរន្ធ Gi1/0/3 និង Gi1/0/7 ជាប់ស្ថានភាព power-deny / err-disable។',
          'កំណត់ហេតុ %ILPOWER-5-POWER_DENIED បញ្ជាក់ថា Switch បានបដិសេធផ្តល់ភ្លើងដល់រន្ធអាទិភាពទាប។',
        ],
      },
      commonPitfalls: {
        en: [
          'Assuming Wi-Fi outages are always wireless controller or DHCP issues.',
          'Sizing PoE switches using average wattage instead of peak/IR-nighttime wattage.',
        ],
        km: [
          'សន្មត់ថារាល់បញ្ហាដាច់ Wi-Fi សុទ្ធតែមកពី Wireless Controller ឬ DHCP។',
          'គណនាថាមពល Switch PoE ដោយប្រើវ៉ាត់មធ្យម ជំនួសឱ្យថាមពលខ្ពស់បំផុតពេលយប់ (IR)។',
        ],
      },
      takeaway: {
        en: 'A switch can have open RJ45 ports and healthy cables yet drop endpoints if its total PoE wattage budget is exceeded.',
        km: 'ទោះបី Switch នៅសល់រន្ធ RJ45 ទំនេរ និងខ្សែល្អក៏ដោយ ក៏វានៅតែផ្តាច់ឧបករណ៍ដែរ ប្រសិនបើថាមពល PoE សរុបលើសកម្រិតកំណត់។',
      },
    },
  },
  {
    id: 'ticket-vlan-trunk',
    code: 'INC-1058',
    severity: 'high',
    reportedBy: 'Devon Brooks (Accounting)',
    topologySummary:
      'Router-GW (VLAN 10, 20, 30) ==[Trunk Gi0/1]==> Access-SW3 ---> Fa0/12..15 (VLAN 30: Accounting)',
    title: {
      en: 'Accounting PCs Stuck on 169.254.x.x',
      km: 'កុំព្យូទ័រផ្នែកគណនេយ្យទទួលបានតែ IP 169.254.x.x (APIPA)',
    },
    osiLayer: {
      en: 'Layer 2 — Data Link / VLAN Trunking',
      km: 'ស្រទាប់ទី ២ (Layer 2) — Data Link / VLAN Trunking',
    },
    userSymptom: {
      en: '“None of the four new desks in Accounting can open shared drives or browse the web. Windows just says No Internet.”',
      km: '«កុំព្យូទ័រថ្មីទាំងបួនគ្រឿងនៅផ្នែកគណនេយ្យមិនអាចបើក Shared Drive ឬចូលអ៊ីនធឺណិតបានទេ។ Windows បង្ហាញថា No Internet។»',
    },
    hint: {
      en: 'The access ports are in VLAN 30, and link lights are green. Check whether VLAN 30 is actually permitted to cross the uplink trunk.',
      km: 'រន្ធ Access Port ត្រូវបានដាក់ក្នុង VLAN 30 ហើយភ្លើងខ្សែភ្ជាប់ពណ៌បៃតងធម្មតា។ សូមពិនិត្យថាតើ VLAN 30 ត្រូវបានអនុញ្ញាតឱ្យឆ្លងកាត់ Uplink Trunk ឬទេ។',
    },
    evidenceSteps: [
      {
        id: 'pc-ipconfig',
        layerLabel: { en: 'L3 • Endpoint IP Config', km: 'L3 • ការកំណត់ IP លើកុំព្យូទ័រ' },
        commandOrCheck: 'ipconfig /all (on PC-ACCT-04)',
        summary: {
          en: 'Check IP address, subnet mask, and DHCP lease status on affected PC.',
          km: 'ពិនិត្យអាសយដ្ឋាន IP, Subnet Mask និងស្ថានភាពទទួល IP ពី DHCP លើកុំព្យូទ័រមានបញ្ហា។',
        },
        isKeyClue: false,
        output: `Ethernet adapter Ethernet0:
   Media State . . . . . . . . . . . : Media connected
   DHCP Enabled. . . . . . . . . . . : Yes
   Autoconfiguration IPv4 Address. . : 169.254.88.14 (Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . : (none)`,
      },
      {
        id: 'access-port',
        layerLabel: { en: 'L2 • Access Port VLAN', km: 'L2 • ការកំណត់ Access Port VLAN' },
        commandOrCheck: 'show interface Fa0/12 switchport',
        summary: {
          en: 'Verify access port mode and assigned VLAN on Access-SW3.',
          km: 'ផ្ទៀងផ្ទាត់មុខងារ Access Port និង VLAN ដែលបានកំណត់លើ Access-SW3។',
        },
        isKeyClue: false,
        output: `Name: Fa0/12
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 30 (ACCOUNTING)
Port Status: up/up (connected)`,
      },
      {
        id: 'trunk-check',
        layerLabel: { en: 'L2 • Uplink Trunk Config', km: 'L2 • ការកំណត់ Uplink Trunk' },
        commandOrCheck: 'show interfaces trunk',
        summary: {
          en: 'Inspect allowed and forwarding VLANs on trunk Gi0/1.',
          km: 'ពិនិត្យបញ្ជី VLAN ដែលត្រូវបានអនុញ្ញាតឱ្យឆ្លងកាត់លើ Trunk Gi0/1។',
        },
        isKeyClue: true,
        output: `Port      Mode         Encapsulation  Status        Native vlan
Gi0/1     on           802.1q         trunking      1

Port      Vlans allowed on trunk
Gi0/1     10,20

Port      Vlans in spanning tree forwarding state and not pruned
Gi0/1     10,20`,
      },
      {
        id: 'router-subif',
        layerLabel: { en: 'L3 • Router Subinterface & DHCP', km: 'L3 • Subinterface និង DHCP លើ Router' },
        commandOrCheck: 'show ip interface brief | include .30',
        summary: {
          en: 'Confirm Router-GW has an active SVI/subinterface and DHCP relay for VLAN 30.',
          km: 'ផ្ទៀងផ្ទាត់ថា Router-GW មាន Subinterface និង DHCP Relay សម្រាប់ VLAN 30 កំពុងដំណើរការ។',
        },
        isKeyClue: false,
        output: `Interface              IP-Address      OK? Method Status   Protocol
GigabitEthernet0/0.30  10.20.30.1      YES manual up       up
DHCP Relay: 10.20.100.10 (Reachable)`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-trunk-prune',
        correct: true,
        label: {
          en: 'VLAN 30 is missing from the allowed VLAN list on uplink trunk Gi0/1',
          km: 'VLAN 30 មិនទាន់ត្រូវបានបញ្ចូលក្នុងបញ្ជី VLAN អនុញ្ញាតលើ Uplink Trunk Gi0/1 ទេ',
        },
      },
      {
        id: 'rc-access-vlan',
        correct: false,
        label: {
          en: 'Access port Fa0/12 was left in default VLAN 1',
          km: 'រន្ធ Access Port Fa0/12 ត្រូវបានទុកចោលក្នុង VLAN 1 លំនាំដើម',
        },
      },
      {
        id: 'rc-duplex',
        correct: false,
        label: {
          en: 'Speed/duplex mismatch on PC-ACCT-04 NIC',
          km: 'ការកំណត់ Speed/Duplex មិនត្រូវគ្នាលើកាតបណ្តាញរបស់ PC-ACCT-04',
        },
      },
      {
        id: 'rc-dns',
        correct: false,
        label: {
          en: 'DNS server is unreachable from VLAN 30',
          km: 'មិនអាចភ្ជាប់ទៅកាន់ DNS Server ពី VLAN 30 បានទេ',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-add-vlan',
        correct: true,
        label: {
          en: 'Add VLAN 30 to the trunk allowed list: switchport trunk allowed vlan add 30',
          km: 'បន្ថែម VLAN 30 ទៅក្នុងបញ្ជីអនុញ្ញាតលើ Trunk៖ switchport trunk allowed vlan add 30',
        },
      },
      {
        id: 'rem-static-ip',
        correct: false,
        label: {
          en: 'Assign 169.254.88.14 as a static gateway on the router',
          km: 'កំណត់ 169.254.88.14 ជា Gateway ថេរនៅលើ Router',
        },
      },
      {
        id: 'rem-native',
        correct: false,
        label: {
          en: 'Change the native VLAN on Gi0/1 to VLAN 30',
          km: 'ប្តូរ Native VLAN នៅលើ Gi0/1 ទៅជា VLAN 30',
        },
      },
      {
        id: 'rem-reboot-pc',
        correct: false,
        label: {
          en: 'Flush DNS and reboot the Accounting PCs',
          km: 'លុប DNS Cache ហើយចាប់ផ្តើមកុំព្យូទ័រផ្នែកគណនេយ្យឡើងវិញ',
        },
      },
    ],
    debrief: {
      systematicOrder: {
        en: [
          'Layer 1/3 Symptom: 169.254.x.x (APIPA) means DHCP Discover frames never received a DHCP Offer.',
          'Layer 2 Access Check: Verified Fa0/12 is up/up and correctly placed in VLAN 30.',
          'Layer 2 Trunk Check: Inspected Gi0/1 trunk and found VLAN 30 was never added to the allowed VLAN list.',
        ],
        km: [
          'រោគសញ្ញាស្រទាប់ ១/៣៖ ការទទួលបាន 169.254.x.x (APIPA) មានន័យថាសំណើ DHCP Discover មិនបានទទួលការឆ្លើយតប DHCP Offer ទេ។',
          'ត្រួតពិនិត្យ Access Port ស្រទាប់ទី ២៖ ផ្ទៀងផ្ទាត់ថា Fa0/12 ដំណើរការ up/up និងស្ថិតក្នុង VLAN 30 ត្រឹមត្រូវ។',
          'ត្រួតពិនិត្យ Trunk ស្រទាប់ទី ២៖ រកឃើញថា Trunk Gi0/1 អនុញ្ញាតតែ VLAN 10 និង 20 ដោយខ្វះ VLAN 30។',
        ],
      },
      keyClues: {
        en: [
          'show interfaces trunk listed only VLANs 10,20 under Vlans allowed on trunk.',
          'Router-GW subinterface Gi0/0.30 was up/up, proving the upstream gateway was ready.',
        ],
        km: [
          'ពាក្យបញ្ជា show interfaces trunk បង្ហាញតែ VLAN 10,20 ប៉ុណ្ណោះក្នុងបញ្ជីអនុញ្ញាត។',
          'Subinterface Gi0/0.30 លើ Router-GW បើកដំណើរការធម្មតា បញ្ជាក់ថាខាងលើរួចរាល់ហើយ។',
        ],
      },
      commonPitfalls: {
        en: [
          'Running switchport trunk allowed vlan 30 instead of ... allowed vlan add 30 (which overwrites 10,20 and breaks everyone else!).',
          'Blaming the DHCP server before checking if Layer 2 frames can reach the router.',
        ],
        km: [
          'ប្រើពាក្យបញ្ជា switchport trunk allowed vlan 30 ដោយភ្លេចពាក្យ add (ដែលនឹងលុប VLAN 10,20 ចោល ធ្វើឱ្យអ្នកដទៃដាច់បណ្តាញដែរ)។',
          'បន្ទោស DHCP Server មុនពេលពិនិត្យថាតើទិន្នន័យ Layer 2 អាចឆ្លងទៅ Router បានឬនៅ។',
        ],
      },
      takeaway: {
        en: 'A 169.254.x.x address with a green link light almost always points to a Layer 2 VLAN/trunking or DHCP reachability break.',
        km: 'អាសយដ្ឋាន 169.254.x.x ជាមួយនឹងភ្លើងខ្សែភ្ជាប់ពណ៌បៃតង ភាគច្រើនបំផុតបណ្តាលមកពីបញ្ហា VLAN/Trunking នៅស្រទាប់ទី ២ ឬការតភ្ជាប់ទៅ DHCP ត្រូវបានរាំងស្ទះ។',
      },
    },
  },
  {
    id: 'ticket-subnet-gw',
    code: 'INC-1071',
    severity: 'medium',
    reportedBy: 'Carlos Mendez (Lab Instructor)',
    topologySummary:
      'Core-R1 (192.168.50.1/25) ---> Lab-SW1 ---> PC-Lab-09 (Static IP) + Lab-Printer (192.168.50.20/25)',
    title: {
      en: 'Lab-B PC Reaches Printer, Fails Everything Else',
      km: 'កុំព្យូទ័រ Lab-B ស្គាល់ម៉ាស៊ីនព្រីនធ័រ ប៉ុន្តែមិនអាចចេញទៅខាងក្រៅបានទេ',
    },
    osiLayer: {
      en: 'Layer 3 — Network / Subnet & Gateway',
      km: 'ស្រទាប់ទី ៣ (Layer 3) — បណ្តាញ / Subnet និង Gateway',
    },
    userSymptom: {
      en: '“Workstation 9 in Lab B can print to the local lab printer just fine, so the cable is good, right? But it cannot reach the internet or the file server.”',
      km: '«កុំព្យូទ័រលេខ ៩ ក្នុងបន្ទប់ Lab B អាចព្រីនឯកសារទៅម៉ាស៊ីនព្រីនធ័រក្នុងបន្ទប់បានធម្មតា ដូច្នេះខ្សែប្រហែលជាមិនខូចទេមែនទេ? ប៉ុន្តែវាមិនអាចចូលអ៊ីនធឺណិត ឬ File Server បានសោះ។»',
    },
    hint: {
      en: 'Compare the static IP configuration on PC-Lab-09 against the actual /25 subnet (192.168.50.0/25) and router gateway (.1).',
      km: 'សូមប្រៀបធៀបការកំណត់ Static IP លើ PC-Lab-09 ជាមួយនឹងបណ្តាញរង /25 ពិតប្រាកដ (192.168.50.0/25) និង Gateway របស់ Router (.1)។',
    },
    evidenceSteps: [
      {
        id: 'lab-link',
        layerLabel: { en: 'L1/L2 • Link & VLAN', km: 'L1/L2 • តំណភ្ជាប់ និង VLAN' },
        commandOrCheck: 'show interface Gi0/9 status',
        summary: {
          en: 'Confirm physical link and VLAN membership for PC-Lab-09.',
          km: 'បញ្ជាក់ស្ថានភាពតំណភ្ជាប់រូបវន្ត និងសមាជិកភាព VLAN សម្រាប់ PC-Lab-09។',
        },
        isKeyClue: false,
        output: `Port      Name       Status       Vlan  Duplex  Speed
Gi0/9     PC-Lab-09  connected    50    a-full  a-1000`,
      },
      {
        id: 'lab-ipconfig',
        layerLabel: { en: 'L3 • Static Host Config', km: 'L3 • ការកំណត់ IP ថេរលើម៉ាស៊ីន' },
        commandOrCheck: 'ipconfig /all (on PC-Lab-09)',
        summary: {
          en: 'Inspect manually configured IPv4 address, mask, and default gateway.',
          km: 'ពិនិត្យអាសយដ្ឋាន IPv4, Subnet Mask និង Default Gateway ដែលបានបញ្ចូលដោយដៃ។',
        },
        isKeyClue: true,
        output: `Ethernet adapter Ethernet0:
   DHCP Enabled. . . . . . . . . . . : No
   IPv4 Address. . . . . . . . . . . : 192.168.50.42
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.50.254
   DNS Servers . . . . . . . . . . . : 10.20.100.5`,
      },
      {
        id: 'lab-arp-ping',
        layerLabel: { en: 'L3 • Local vs Off-Subnet Ping', km: 'L3 • តេស្ត Ping ក្នុង និងក្រៅបណ្តាញរង' },
        commandOrCheck: 'ping 192.168.50.20 && ping 192.168.50.1 && ping 192.168.50.254',
        summary: {
          en: 'Test reachability to local printer, real gateway (.1), and configured gateway (.254).',
          km: 'សាកល្បង Ping ទៅម៉ាស៊ីនព្រីនធ័រ (.20), Gateway ពិត (.1) និង Gateway ដែលបានកំណត់ (.254)។',
        },
        isKeyClue: true,
        output: `Pinging 192.168.50.20 (Lab Printer): 4/4 replies, RTT=1ms
Pinging 192.168.50.1 (Core-R1):      4/4 replies, RTT=1ms
Pinging 192.168.50.254 (Configured): Request timed out (100% loss)`,
      },
      {
        id: 'router-int',
        layerLabel: { en: 'L3 • Router Interface', km: 'L3 • ចំណុចប្រទាក់ Router' },
        commandOrCheck: 'show ip interface Gi0/0.50',
        summary: {
          en: 'Verify Lab-B subnet mask and gateway IP on Core-R1.',
          km: 'ផ្ទៀងផ្ទាត់ Subnet Mask និង Gateway IP របស់ Lab-B នៅលើ Core-R1។',
        },
        isKeyClue: false,
        output: `GigabitEthernet0/0.50 is up, line protocol is up
  Internet address is 192.168.50.1/25 (255.255.255.128)
  Broadcast address is 192.168.50.127`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-mask-gw',
        correct: true,
        label: {
          en: 'Wrong static Subnet Mask (/24 instead of /25) and wrong Default Gateway (.254 instead of .1)',
          km: 'កំណត់ Subnet Mask ខុស (/24 ជំនួសឱ្យ /25) និង Default Gateway ខុស (.254 ជំនួសឱ្យ .1)',
        },
      },
      {
        id: 'rc-arp-block',
        correct: false,
        label: {
          en: 'Switch port security is blocking ARP to the router',
          km: 'មុខងារ Port Security របស់ Switch កំពុងបិទ ARP ទៅកាន់ Router',
        },
      },
      {
        id: 'rc-dns-down',
        correct: false,
        label: {
          en: 'DNS server 10.20.100.5 is offline',
          km: 'ម៉ាស៊ីនមេ DNS 10.20.100.5 ឈប់ដំណើរការ',
        },
      },
      {
        id: 'rc-isp',
        correct: false,
        label: {
          en: 'ISP uplink is down for all of Lab B',
          km: 'ខ្សែភ្ជាប់ ISP ដាច់សម្រាប់បន្ទប់ Lab B ទាំងមូល',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-fix-static',
        correct: true,
        label: {
          en: 'Set PC-Lab-09 mask to 255.255.255.128 (/25) and Default Gateway to 192.168.50.1 (or switch to DHCP)',
          km: 'កែ Subnet Mask លើ PC-Lab-09 ទៅ 255.255.255.128 (/25) និង Default Gateway ទៅ 192.168.50.1 (ឬប្តូរប្រើ DHCP)',
        },
      },
      {
        id: 'rem-change-printer',
        correct: false,
        label: {
          en: 'Change the Lab Printer IP to 192.168.50.254',
          km: 'ប្តូរ IP របស់ម៉ាស៊ីនព្រីនធ័រទៅជា 192.168.50.254',
        },
      },
      {
        id: 'rem-flush-arp',
        correct: false,
        label: {
          en: 'Run arp -d * on PC-Lab-09 and reboot the switch',
          km: 'ដំណើរការ arp -d * លើ PC-Lab-09 ហើយចាប់ផ្តើម Switch ឡើងវិញ',
        },
      },
      {
        id: 'rem-add-route',
        correct: false,
        label: {
          en: 'Add a static route on the printer pointing to 192.168.50.42',
          km: 'បន្ថែម Static Route លើម៉ាស៊ីនព្រីនធ័រចង្អុលទៅ 192.168.50.42',
        },
      },
    ],
    debrief: {
      systematicOrder: {
        en: [
          'Layer 1/2: Confirmed Gi0/9 is connected in VLAN 50; local ping to printer (.20) proves L1/L2 work.',
          'Layer 3 Host Check: Inspected ipconfig /all and spotted static /24 mask + .254 gateway.',
          'Layer 3 Gateway Check: Router uses 192.168.50.1/25 (.254 is outside the /25 range 192.168.50.0–.127!).',
        ],
        km: [
          'ស្រទាប់ ១/២៖ បញ្ជាក់ថា Gi0/9 ភ្ជាប់ក្នុង VLAN 50 ហើយការ Ping ម៉ាស៊ីនព្រីនធ័រ (.20) បង្ហាញថា L1/L2 ដំណើរការល្អ។',
          'ពិនិត្យ Layer 3 លើម៉ាស៊ីន៖ ឃើញការកំណត់ Static IP ប្រើ Mask /24 និង Gateway .254។',
          'ពិនិត្យ Gateway ស្រទាប់ទី ៣៖ Router ប្រើ 192.168.50.1/25 (អាសយដ្ឋាន .254 ស្ថិតនៅក្រៅចន្លោះ /25 គឺ .0–.127 ទាំងស្រុង)។',
        ],
      },
      keyClues: {
        en: [
          'PC-Lab-09 could ping 192.168.50.1 directly, proving L2/L3 local delivery worked.',
          '192.168.50.254 is not even in the 192.168.50.0/25 subnet — off-subnet traffic had nowhere to go.',
        ],
        km: [
          'PC-Lab-09 អាច Ping ទៅ 192.168.50.1 បានដោយផ្ទាល់ បង្ហាញថាការបញ្ជូនទិន្នន័យក្នុងបណ្តាញផ្ទាល់ដំណើរការល្អ។',
          'អាសយដ្ឋាន 192.168.50.254 មិនមែនស្ថិតក្នុងបណ្តាញរង 192.168.50.0/25 ទេ ដូច្នេះទិន្នន័យចេញក្រៅបណ្តាញគ្មានផ្លូវទៅ។',
        ],
      },
      commonPitfalls: {
        en: [
          'Assuming local subnet reachability means Layer 3 gateway/mask settings are correct.',
          'Guessing .254 as a gateway without checking the actual VLSM subnet boundaries.',
        ],
        km: [
          'ស្មានថាពេលស្គាល់ឧបករណ៍ក្នុងបណ្តាញតែមួយ មានន័យថា Gateway និង Subnet Mask ត្រឹមត្រូវហើយ។',
          'ទាយដាក់ Gateway លេខ .254 ដោយមិនបានគណនាព្រំដែន VLSM Subnet ពិតប្រាកដ។',
        ],
      },
      takeaway: {
        en: 'Local-only connectivity (printer works, internet fails) is the classic signature of a wrong default gateway or subnet mask mismatch.',
        km: 'ការភ្ជាប់បានតែក្នុងបណ្តាញក្នុងស្រុក (ព្រីនធ័រដើរ តែអ៊ីនធឺណិតមិនដើរ) គឺជារោគសញ្ញាបុរាណនៃការកំណត់ Default Gateway ឬ Subnet Mask ខុស។',
      },
    },
  },
  {
    id: 'ticket-dns-fail',
    code: 'INC-1084',
    severity: 'high',
    reportedBy: 'Priya Nair (Sales Lead)',
    topologySummary:
      'Branch-LAN (10.30.10.0/24) ---> Branch-FW (10.30.10.1) ---> ISP | Internal DNS: 10.30.10.5',
    title: {
      en: '“Internet Is Down” Yet Teams Call Stays Alive',
      km: 'បុគ្គលិកថា «ដាច់អ៊ីនធឺណិត» ប៉ុន្តែការហៅ Teams នៅតែនិយាយគ្នាបានធម្មតា',
    },
    osiLayer: {
      en: 'Layer 7 — Application / DNS',
      km: 'ស្រទាប់ទី ៧ (Layer 7) — កម្មវិធី / DNS',
    },
    userSymptom: {
      en: '“Our entire branch internet is down! Nobody can open websites or the CRM, though weirdly my ongoing Teams audio call never dropped.”',
      km: '«អ៊ីនធឺណិតសាខាយើងដាច់ទាំងស្រុងហើយ! គ្មានអ្នកណាបើកវេបសាយ ឬ CRM បានទេ ប៉ុន្តែចម្លែកត្រង់ការហៅសំឡេងលើ Teams របស់ខ្ញុំមិនដាច់សោះ។»',
    },
    hint: {
      en: 'An active Teams media stream keeps flowing over IP even when name resolution breaks. Test raw IP ping vs DNS lookup.',
      km: 'ការហៅ Teams ដែលកំពុងដំណើរការបន្តប្រើ IP ដោយផ្ទាល់ទោះបីការបកប្រែឈ្មោះខូចក៏ដោយ។ សូមតេស្ត Ping IP ផ្ទាល់ ធៀបនឹង DNS Lookup។',
    },
    evidenceSteps: [
      {
        id: 'gw-isp-ping',
        layerLabel: { en: 'L3 • IP Connectivity Check', km: 'L3 • តេស្តការតភ្ជាប់ IP' },
        commandOrCheck: 'ping 10.30.10.1 && ping 8.8.8.8',
        summary: {
          en: 'Test Layer 3 reachability to default gateway and external public IP.',
          km: 'សាកល្បងការតភ្ជាប់ស្រទាប់ទី ៣ ទៅកាន់ Default Gateway និង IP សាធារណៈខាងក្រៅ។',
        },
        isKeyClue: true,
        output: `Pinging 10.30.10.1: 4/4 replies, RTT=1ms (0% loss)
Pinging 8.8.8.8:    4/4 replies, RTT=14ms (0% loss)`,
      },
      {
        id: 'dns-lookup',
        layerLabel: { en: 'L7 • DNS Resolution Test', km: 'L7 • តេស្តការបកប្រែឈ្មោះ DNS' },
        commandOrCheck: 'nslookup crm.company.local 10.30.10.5 && nslookup google.com 10.30.10.5',
        summary: {
          en: 'Query the configured internal DNS server (10.30.10.5) for internal and external names.',
          km: 'សាកសួរម៉ាស៊ីនមេ DNS ខាងក្នុង (10.30.10.5) ដើម្បីបកប្រែឈ្មោះខាងក្នុង និងខាងក្រៅ។',
        },
        isKeyClue: true,
        output: `Server:  UnKnown
Address:  10.30.10.5

DNS request timed out.
    timeout was 2 seconds.
*** Request to UnKnown timed out`,
      },
      {
        id: 'dns-port-check',
        layerLabel: { en: 'L4/L7 • DNS Service Health', km: 'L4/L7 • ស្ថានភាពសេវាកម្ម DNS' },
        commandOrCheck: 'nc -zvu 10.30.10.5 53 && systemctl status named (on 10.30.10.5)',
        summary: {
          en: 'Check if UDP/TCP port 53 is listening on the internal DNS server.',
          km: 'ពិនិត្យថាតើច្រក UDP/TCP 53 កំពុងបើកស្តាប់លើម៉ាស៊ីនមេ DNS ខាងក្នុងឬទេ។',
        },
        isKeyClue: false,
        output: `nc: connect to 10.30.10.5 port 53 (tcp) failed: Connection refused
named.service - Berkeley Internet Name Domain (DNS)
   Loaded: loaded
   Active: failed (Result: exit-code) — Out of memory / crashed`,
      },
      {
        id: 'wan-link',
        layerLabel: { en: 'L1/L3 • Firewall WAN Status', km: 'L1/L3 • ស្ថានភាព WAN លើ Firewall' },
        commandOrCheck: 'show interface wan0',
        summary: {
          en: 'Confirm ISP circuit and NAT translations on Branch-FW.',
          km: 'បញ្ជាក់ស្ថានភាពខ្សែ ISP និង NAT នៅលើ Branch-FW។',
        },
        isKeyClue: false,
        output: `wan0: UP, 500Mbps/500Mbps, Public IP 203.0.113.44
Active NAT sessions: 184`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-dns-service',
        correct: true,
        label: {
          en: 'Internal DNS resolver (10.30.10.5) service crashed, breaking hostname-to-IP resolution',
          km: 'សេវាកម្ម DNS ខាងក្នុង (10.30.10.5) បានគាំងឈប់ដំណើរការ ធ្វើឱ្យបកប្រែឈ្មោះទៅជា IP មិនបាន',
        },
      },
      {
        id: 'rc-isp-cut',
        correct: false,
        label: {
          en: 'ISP fiber circuit is down',
          km: 'ខ្សែ Fiber របស់ក្រុមហ៊ុនអ៊ីនធឺណិត (ISP) ដាច់',
        },
      },
      {
        id: 'rc-nat',
        correct: false,
        label: {
          en: 'Firewall NAT pool is exhausted',
          km: 'អស់អាសយដ្ឋានក្នុង NAT Pool របស់ Firewall',
        },
      },
      {
        id: 'rc-stp',
        correct: false,
        label: {
          en: 'Spanning Tree loop on Branch-SW1',
          km: 'កើតមាន Loop Spanning Tree នៅលើ Branch-SW1',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-restart-dns',
        correct: true,
        label: {
          en: 'Restart the DNS service on 10.30.10.5 and configure a secondary DNS server in DHCP scope',
          km: 'ចាប់ផ្តើមសេវាកម្ម DNS លើ 10.30.10.5 ឡើងវិញ និងបន្ថែម DNS Server បម្រុងទីពីរក្នុង DHCP Scope',
        },
      },
      {
        id: 'rem-call-isp',
        correct: false,
        label: {
          en: 'Open an emergency fiber-cut ticket with the ISP',
          km: 'រាយការណ៍បន្ទាន់ទៅកាន់ ISP ថាដាច់ខ្សែ Fiber',
        },
      },
      {
        id: 'rem-clear-nat',
        correct: false,
        label: {
          en: 'Clear the firewall NAT table and reboot Branch-FW',
          km: 'លុបតារាង NAT លើ Firewall ហើយចាប់ផ្តើម Branch-FW ឡើងវិញ',
        },
      },
      {
        id: 'rem-change-vlans',
        correct: false,
        label: {
          en: 'Move Sales PCs to the Guest VLAN',
          km: 'ផ្លាស់ប្តូរកុំព្យូទ័រផ្នែកលក់ទៅកាន់ Guest VLAN',
        },
      },
    ],
    debrief: {
      systematicOrder: {
        en: [
          'Layer 3 Test First: Pinging 8.8.8.8 succeeded, immediately proving the ISP and routing are healthy.',
          'Layer 7 DNS Test: nslookup against 10.30.10.5 timed out, isolating the failure to name resolution.',
          'Service Verification: Confirmed named/DNS daemon crashed on 10.30.10.5 with no secondary DNS fallback.',
        ],
        km: [
          'តេស្តស្រទាប់ទី ៣ មុន៖ ការ Ping 8.8.8.8 ជោគជ័យ បញ្ជាក់ភ្លាមៗថាខ្សែ ISP និង Routing ដំណើរការល្អ។',
          'តេស្ត DNS ស្រទាប់ទី ៧៖ ពាក្យបញ្ជា nslookup ទៅ 10.30.10.5 ផុតកំណត់ពេល ដោយបង្ហាញថាបញ្ហានៅត្រង់ការបកប្រែឈ្មោះ។',
          'ពិនិត្យសេវាកម្ម៖ រកឃើញថា named/DNS daemon លើ 10.30.10.5 បានគាំង ហើយគ្មាន DNS បម្រុងទីពីរទេ។',
        ],
      },
      keyClues: {
        en: [
          'Users said "internet is down" while an existing Teams RTP stream (already using IP) kept working.',
          'ping 8.8.8.8 succeeded with 0% loss while nslookup timed out.',
        ],
        km: [
          'អ្នកប្រើប្រាស់ថា «ដាច់អ៊ីនធឺណិត» ប៉ុន្តែការហៅ Teams ដែលកំពុងប្រើ IP ស្រាប់នៅតែបន្តដើរ។',
          'ping 8.8.8.8 ជោគជ័យ 0% loss ខណៈពេលដែល nslookup ផុតកំណត់ពេល។',
        ],
      },
      commonPitfalls: {
        en: [
          'Taking "the internet is down" literally and escalating to the ISP without testing a raw IP ping.',
          'Deploying only a single DNS server in DHCP options with no secondary resolver.',
        ],
        km: [
          'ជឿពាក្យថា «ដាច់អ៊ីនធឺណិត» ភ្លាមៗ ហើយទូរស័ព្ទទៅ ISP ដោយមិនបានសាកល្បង Ping IP ផ្ទាល់ជាមុន។',
          'ដាក់ DNS Server តែមួយគត់ក្នុង DHCP ដោយគ្មានម៉ាស៊ីនមេបម្រុងទីពីរ។',
        ],
      },
      takeaway: {
        en: 'When raw IP pings (e.g., 8.8.8.8) work but websites fail, you have a Layer 7 DNS issue—not a Layer 3 outage.',
        km: 'នៅពេលអាច Ping IP ផ្ទាល់ (ឧ. 8.8.8.8) បាន ប៉ុន្តែបើកវេបសាយមិនកើត នោះគឺជាបញ្ហា DNS នៅស្រទាប់ទី ៧ — មិនមែនដាច់បណ្តាញស្រទាប់ទី ៣ ទេ។',
      },
    },
  },
  {
    id: 'ticket-acl-block',
    code: 'INC-1099',
    severity: 'medium',
    reportedBy: 'Jordan Patel (HR Ops)',
    topologySummary:
      'Staff-WiFi (10.20.40.0/24) ---> Core-FW (ACL: WIFI-TO-SERVERS) ---> Server-VLAN (10.20.100.0/24) ---> HR-App (10.20.100.25:443)',
    title: {
      en: 'HR Web App Unreachable from Staff Wi-Fi',
      km: 'កម្មវិធីវេប HR មិនអាចចូលប្រើពី Staff Wi-Fi បានទេ',
    },
    osiLayer: {
      en: 'Layer 3/4 — Firewall / ACL Policy',
      km: 'ស្រទាប់ទី ៣/៤ — គោលការណ៍ Firewall / ACL',
    },
    userSymptom: {
      en: '“The new HR Onboarding portal works when I test it from the Server room, but nobody on Staff Wi-Fi can load the HTTPS page.”',
      km: '«គេហទំព័រ HR Onboarding ថ្មីដំណើរការធម្មតាពេលខ្ញុំសាកល្បងនៅបន្ទប់ Server ប៉ុន្តែគ្មានអ្នកណានៅលើ Staff Wi-Fi អាចបើកទំព័រ HTTPS នោះបានទេ។»',
    },
    hint: {
      en: 'Check whether ICMP ping behaves differently from TCP/443, and inspect the ACL rule order on Core-FW.',
      km: 'សូមពិនិត្យលទ្ធផលតេស្តច្រក TCP/443 និងត្រួតពិនិត្យលំដាប់លំដោយនៃវិធាន ACL នៅលើ Core-FW។',
    },
    evidenceSteps: [
      {
        id: 'wifi-dns',
        layerLabel: { en: 'L7 • DNS Resolution', km: 'L7 • ការបកប្រែឈ្មោះ DNS' },
        commandOrCheck: 'nslookup hr-portal.company.local (from Staff-WiFi)',
        summary: {
          en: 'Verify Staff Wi-Fi clients resolve hr-portal to the right IP.',
          km: 'ផ្ទៀងផ្ទាត់ថាម៉ាស៊ីនលើ Staff Wi-Fi បកប្រែឈ្មោះ hr-portal ទៅ IP ត្រឹមត្រូវ។',
        },
        isKeyClue: false,
        output: `Name:    hr-portal.company.local
Address: 10.20.100.25`,
      },
      {
        id: 'port-443-test',
        layerLabel: { en: 'L4 • TCP Port 443 Reachability', km: 'L4 • តេស្តច្រក TCP 443' },
        commandOrCheck: 'nc -zv -w 3 10.20.100.25 443 (from Staff-WiFi)',
        summary: {
          en: 'Test TCP 3-way handshake to HR-App on port 443.',
          km: 'សាកល្បងភ្ជាប់ TCP 3-way handshake ទៅកាន់ HR-App លើច្រក 443។',
        },
        isKeyClue: true,
        output: `nc: connect to 10.20.100.25 port 443 (tcp) timed out: Operation timed out`,
      },
      {
        id: 'fw-acl',
        layerLabel: { en: 'L3/L4 • Firewall ACL & Hit Counts', km: 'L3/L4 • តារាង ACL និងចំនួន Hit លើ Firewall' },
        commandOrCheck: 'show access-lists WIFI-TO-SERVERS (on Core-FW)',
        summary: {
          en: 'Inspect firewall rules and hit counters between Staff-WiFi and Server-VLAN.',
          km: 'ពិនិត្យវិធាន Firewall និងចំនួន Matches រវាង Staff-WiFi និង Server-VLAN។',
        },
        isKeyClue: true,
        output: `Extended IP access list WIFI-TO-SERVERS
  10 permit udp 10.20.40.0 0.0.0.255 host 10.20.100.5 eq 53 (4120 matches)
  20 permit tcp 10.20.40.0 0.0.0.255 host 10.20.100.12 eq 443 (890 matches)
  30 deny ip 10.20.40.0 0.0.0.255 10.20.100.0 0.0.0.255 log (318 matches)
  40 permit tcp 10.20.40.0 0.0.0.255 host 10.20.100.25 eq 443 (0 matches)`,
      },
      {
        id: 'server-listen',
        layerLabel: { en: 'L4/L7 • HR-App Local Socket', km: 'L4/L7 • សេវាកម្ម Web លើម៉ាស៊ីនមេ' },
        commandOrCheck: 'ss -tlnp | grep 443 (on 10.20.100.25)',
        summary: {
          en: 'Verify the web server daemon is listening on 443.',
          km: 'ផ្ទៀងផ្ទាត់ថាសេវាកម្ម Web Server កំពុងបើកស្តាប់លើច្រក 443។',
        },
        isKeyClue: false,
        output: `LISTEN 0 512 0.0.0.0:443 0.0.0.0:* users:(("nginx",pid=1142,fd=6))`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-acl-order',
        correct: true,
        label: {
          en: 'Firewall ACL rule 30 (deny ip) is placed before rule 40 (permit tcp 443 to 10.20.100.25), shadowing it',
          km: 'វិធាន ACL លេខ 30 (deny ip) ស្ថិតនៅពីលើវិធានលេខ 40 (permit tcp 443 ទៅ 10.20.100.25) ធ្វើឱ្យបាំងជាន់វិធានលេខ 40',
        },
      },
      {
        id: 'rc-nginx-down',
        correct: false,
        label: {
          en: 'Nginx web service on 10.20.100.25 is stopped',
          km: 'សេវាកម្ម Nginx Web លើ 10.20.100.25 ត្រូវបានបិទ',
        },
      },
      {
        id: 'rc-dns-wrong',
        correct: false,
        label: {
          en: 'DNS resolves hr-portal.company.local to the wrong IP',
          km: 'DNS បកប្រែឈ្មោះ hr-portal.company.local ទៅអាសយដ្ឋាន IP ខុស',
        },
      },
      {
        id: 'rc-wifi-ap',
        correct: false,
        label: {
          en: 'Staff Wi-Fi access points are offline',
          km: 'ឧបករណ៍ផ្សាយ Staff Wi-Fi APs បានដាច់អស់',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-reorder-acl',
        correct: true,
        label: {
          en: 'Move the permit tcp ... host 10.20.100.25 eq 443 rule above the deny ip rule (e.g., sequence 25)',
          km: 'រំកិលវិធាន permit tcp ... host 10.20.100.25 eq 443 ឡើងទៅលើវិធាន deny ip (ឧ. លេខលំដាប់ 25)',
        },
      },
      {
        id: 'rem-restart-nginx',
        correct: false,
        label: {
          en: 'Restart nginx on 10.20.100.25',
          km: 'ចាប់ផ្តើម Nginx លើ 10.20.100.25 ឡើងវិញ',
        },
      },
      {
        id: 'rem-permit-any',
        correct: false,
        label: {
          en: 'Delete the entire WIFI-TO-SERVERS ACL and permit all traffic',
          km: 'លុប ACL WIFI-TO-SERVERS ទាំងមូលចោល ហើយបើកអនុញ្ញាតចរាចរណ៍ទាំងអស់',
        },
      },
      {
        id: 'rem-change-port',
        correct: false,
        label: {
          en: 'Move the HR portal from HTTPS (443) to HTTP (80)',
          km: 'ប្តូរកម្មវិធី HR ពី HTTPS (443) ទៅ HTTP (80)',
        },
      },
    ],
    debrief: {
      systematicOrder: {
        en: [
          'Layer 7 DNS: Confirmed hr-portal resolves to 10.20.100.25.',
          'Layer 4 Socket & Transport: Server is listening on 443, but TCP handshake from Staff-WiFi times out.',
          'Layer 3/4 ACL Inspection: Top-down ACL evaluation hit rule 30 (deny ip) before ever reaching rule 40 (permit 443).',
        ],
        km: [
          'DNS ស្រទាប់ទី ៧៖ បញ្ជាក់ថា hr-portal បកប្រែទៅ 10.20.100.25 ត្រឹមត្រូវ។',
          'Transport ស្រទាប់ទី ៤៖ ម៉ាស៊ីនមេបើកស្តាប់លើច្រក 443 ធម្មតា ប៉ុន្តែ TCP Handshake ពី Staff-WiFi ផុតកំណត់ពេល។',
          'ពិនិត្យ ACL ស្រទាប់ទី ៣/៤៖ ការត្រួតពិនិត្យពីលើចុះក្រោមបានប៉ះវិធានលេខ 30 (deny ip) មុនពេលឈានដល់វិធានលេខ 40 (permit 443)។',
        ],
      },
      keyClues: {
        en: [
          'Rule 30 had 318 deny matches while rule 40 right below it had 0 matches.',
          'ACL rules are evaluated strictly top-down — first match wins.',
        ],
        km: [
          'វិធានលេខ 30 មានការបិទចរាចរណ៍ចំនួន 318 matches ខណៈវិធានលេខ 40 នៅខាងក្រោមមាន 0 matches។',
          'វិធាន ACL ត្រូវបានអនុវត្តតាមលំដាប់ពីលើចុះក្រោម — លក្ខខណ្ឌណាត្រូវមុន គឺសម្រេចយកមួយនោះភ្លាម។',
        ],
      },
      commonPitfalls: {
        en: [
          'Appending a new permit rule to the bottom of an ACL without noticing an explicit deny above it.',
          'Fixing an ACL issue by deleting all security policies ("permit ip any any").',
        ],
        km: [
          'បន្ថែមវិធានអនុញ្ញាតថ្មីនៅខាងក្រោមគេនៃ ACL ដោយភ្លេចមើលថាមានវិធាន deny ធំនៅពីលើ។',
          'ដោះស្រាយបញ្ហា ACL ដោយលុបគោលការណ៍សុវត្ថិភាពទាំងអស់ចោល (permit ip any any)។',
        ],
      },
      takeaway: {
        en: 'ACLs and firewall policies are processed top-down: a broad deny rule above a specific permit rule completely shadows the permit.',
        km: 'ACL និងគោលការណ៍ Firewall ដំណើរការពីលើចុះក្រោម៖ វិធាន deny ទូលំទូលាយដែលនៅពីលើវិធាន permit ជាក់លាក់ នឹងបិទបាំងវិធាន permit នោះទាំងស្រុង។',
      },
    },
  },
]

function pick(val, lang) {
  if (val && typeof val === 'object' && ('en' in val || 'km' in val)) {
    return val[lang] ?? val.en
  }
  return val
}

export function getTroubleshootingScenarios(lang = 'en') {
  return SCENARIOS_BILINGUAL.map((s) => ({
    id: s.id,
    code: s.code,
    severity: s.severity,
    reportedBy: s.reportedBy,
    topologySummary: s.topologySummary,
    title: pick(s.title, lang),
    osiLayer: pick(s.osiLayer, lang),
    userSymptom: pick(s.userSymptom, lang),
    hint: pick(s.hint, lang),
    evidenceSteps: s.evidenceSteps.map((step) => ({
      id: step.id,
      layerLabel: pick(step.layerLabel, lang),
      commandOrCheck: step.commandOrCheck,
      summary: pick(step.summary, lang),
      isKeyClue: step.isKeyClue,
      output: step.output,
    })),
    rootCauseOptions: s.rootCauseOptions.map((opt) => ({
      id: opt.id,
      correct: opt.correct,
      label: pick(opt.label, lang),
    })),
    remediationOptions: s.remediationOptions.map((opt) => ({
      id: opt.id,
      correct: opt.correct,
      label: pick(opt.label, lang),
    })),
    debrief: {
      systematicOrder: pick(s.debrief.systematicOrder, lang),
      keyClues: pick(s.debrief.keyClues, lang),
      commonPitfalls: pick(s.debrief.commonPitfalls, lang),
      takeaway: pick(s.debrief.takeaway, lang),
    },
  }))
}

export const TROUBLESHOOTING_SCENARIOS = getTroubleshootingScenarios('en')
