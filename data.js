/* RINGFORM – Übungsdatenbank & Workouts */
(function () {
const NAMES = `A Raises|Human Flag|Human Flag Raises|Wall Walks|Unterstützte Wall Walks|Dips + Transition|Negative Muscle Ups|Unterstützte Muscle Ups|Muscle Ups|Front Lever Gespreizt|Front Lever Gewinkelt|Front Lever Einbeinig lvl 2|Front Lever|Front Lever Pulls Einbeinig|Front Lever Pulls Gewinkelt|Front Lever Pulls Gespreizt|Negative Front Lever Gespreizt|Negative Front Lever Gewinkelt|Negative Front Lever Gehockt lvl 2|Negative Front Lever Einbeinig|Kosaken Kniebeugen|Kosaken Kniebeugen Erhöht|Kosaken Kniebeugen Erhöht mit Gewicht|Kosaken Kniebeugen mit Gewicht|Kosaken Kniebeugen 5 Schritte|Unterstützte Kosaken Kniebeugen|Vierfüßler Schulterblatt Liegestütze|Transition Kniend|Kammgriff Klimmzüge|Kammgriff Klimmzüge mit Band lvl 2|Kammgriff Klimmzüge mit Gewicht|Unterstützte Kammgriff Klimmzüge|Negative Kammgriff Klimmzüge|Kind|Straddle Ups lvl 2|Straddle Ups lvl 3|Straight Bar Dips|Straight Bar Dips + Transition lvl 1|Straight Bar Dips + Transition lvl 2|Unterstützte Shrimp Kniebeugen|High Pulls lvl 1|High Pulls lvl 2|High Pulls lvl 3|Anristen|Anristen Gespreizt|Erschwerte Dips mit Band lvl 1|Erschwerte Dips mit Band lvl 2|Erschwerte Dips mit Band lvl 3|Affe lvl 1|Affe lvl 2|Affe lvl 3|Einarmiges Hängen|Back Lever Gehockt lvl 3|Back Lever Gewinkelt Gespreizt|Back Lever Gespreizt|Back Lever Einbeinig lvl 1|Back Lever|Back Lever Pulls|Back Lever Pulls Gehockt lvl 1|Back Lever Pulls Gehockt lvl 2|Back Lever Pulls Gewinkelt|Back Lever Pulls Gewinkelt Gespreizt|Unterstützte Back Lever Pulls Gehockt lvl 1|Negative Back Lever Gespreizt|Negative Back Lever Gewinkelt Gespreizt|Negative Back Lever Einbeinig|Negative Back Lever Gehockt lvl 2|L-Sitz|L-Sitz Einbeinig|L-Sitz Gehockt|L-Sitz Beugehang|L-Sitz Klimmzüge|L-Sitz Klimmzüge Gehockt|L-Sitz Klimmzüge Einbeinig|Unterstützter L-Sitz|Unterstützter L-Sitz Gehockt|Unterstützter L-Sitz Einbeinig Wechselnd|Unterstützter L-Sitz Einbeinig lvl 2|Jumping Jacks|Einbeinige Kniebeugen|Unterstützte Einbeinige Kniebeugen|Erhöhte Einbeinige Kniebeugen|Einbeinige Kniebeuge Statisch|Pigeon Good Mornings|Passiver Hang|Trizeps Extensions|Trizeps Extensions Einarmig|Trizeps Extensions mit Band lvl 1|Liegende Trizeps Extensions|Erschwerte Liegestütze mit Band lvl 1|Erschwerte Liegestütze mit Band lvl 2|Dips|Tiefe Dips|Dips mit Gewicht|Dips RTO|Unterstützte Dips + Stütz|Unterarmstütz + Beinheben|Hängen mit Ausfallschritt|Hängen mit Drehung|Bulgarian Split Squats|Wadenheben|Wadenheben in der Hocke|Wadenheben mit Gewicht|Einbeiniges Wadenheben|Einbeiniges Wadenheben mit Gewicht|360 Pulls Halb Gehockt|Bizeps Curls|Bizeps Curls lvl 2|Bizeps Curls Alternierend|Bizeps Curls mit Band lvl 1|Bizeps Curls mit Band lvl 2|Bizeps Curls mit Band lvl 3|Einarmige Bizeps Curls|Bizeps Hugs|Negative Pelikan Curls|Z Press|Faustliegestütze Geöffnet|Kniende Liegestütze|Negative Liegestütze|Liegestütze|Liegestütze mit Gewicht|Liegestütze Hohe Position|Liegestütze Erhöhte Füße mit Gewicht|Diamant Liegestütze|Bogenschütze Liegestütze|Negative Bogenschütze Liegestütze|Einarmige Liegestütze|Hindu Liegestütze|Pike Liegestütze|Erhöhte Pike Liegestütze|Spiderman Liegestütze|Explosive Liegestütze|Kobra Liegestütze|Ellenbogen Liegestütze|Tiefer Liegestütz|Protrahierter Liegestütz|Halber Handstand Liegestütz|Liegestütz Rudern|Liegestütz RTO|Liegestütz Elevation Depression lvl 1|Liegestütz Elevation Depression lvl 3|Handgelenk Liegestütze lvl 1|Handgelenk Liegestütze lvl 3|Einarmige Handgelenk Liegestütze lvl 1|Einarmige Handgelenk Liegestütze lvl 2|Bulgarische Liegestütze|Bulgarische Liegestütze Hohe Position|Kniende Bulgarische Liegestütze|Schulterblatt Liegestütze lvl 1|Schulterblatt Liegestütze lvl 3|Dynamischer Ausfallschritt|Hip Raises|Unterstützte Skin The Cat lvl 1|Unterstützte Skin The Cat lvl 2|Skin The Cat Gehockt|Skin The Cat|Skin The Cat Klimmzüge Gehockt|Side Plank lvl 2|Side Plank Crunches lvl 1|Side Plank Crunches lvl 3|Aufschwünge|Aufschwünge + L|Aufschwünge + Exit|Aufschwünge + Handstand|Unterstützte Schulterblatt Klimmzüge|Schulterblatt Klimmzüge lvl 1|Schulterblatt Klimmzüge lvl 2|Einarmige Schulterblatt Klimmzüge|Handstand Schwimmer|Rudern zur Stirn|Rudern zur Stirn Angewinkelt|Rudern Zur Stirn Hohe Position|Rudern|Rudern mit Gewicht|Rudern Zum Bauch|Spine Waves lvl 1|Spine Waves lvl 2|Spine Waves lvl 3|Elbow Plank Reverse lvl 2|Elbow Plank Reverse lvl 3|Mountain Climbers|Mountain Climbers lvl 1|V-Sitz Raises Gespreizt|V-Sitz Raises Gehockt|V-Sitz Gehockt|V-Sitz Schwünge|V Up Hold lvl 1|Schulterkreise Vorwärts|Schulterkreise Rückwärts|Planche Lean lvl 1|Planche Gehockt lvl 1|Planche Gespreizt|Planche Einbeinig lvl 2|Planche|Planche Gehockt mit Band lvl 2|Planche Gehockt mit Band lvl 4|Planche Gehockt mit Band lvl 6|Planche Gespreizt mit Band lvl 1|Planche Gespreizt mit Band lvl 2|Planche Einbeinig mit Band lvl 2|Planche Einbeinig mit Band lvl 3|Dragon Flag|Negative Dragon Flag|Negative Dragon Flag Einbeinig|Einbeinige Dragon Flag|Dragon Flag Gehockt lvl 1|Dragon Flag Gehockt lvl 2|Dragon Flag Raises|Dragon Flag Raises Gehockt lvl 2|Einbeinige Dragon Flag Raises|Dragon Leg Raises|Dragon Press Ups|Dragon Press Up Hold|Hüftkreise|Liegende Hüftkreise lvl 1|Bulgarisches Rudern|Bulgarisches Rudern Angewinkelte Beine|Bulgarisches Rudern Hohe Position|Kniebeugen|Kniebeugen mit Gewicht|Goblet Kniebeugen|Gesprungene Kniebeugen|Unterstützte Gesprungene Kniebeugen|Horse Stance Kniebeugen|Horse Stance Kniebeugen 3 Schritte|Horse Stance Kniebeugen 5 Schritte|Horse Stance 3 Schritte|Horse Stance 5 Schritte|Skater Kniebeugen lvl 1|Dragon Skater Kniebeugen lvl 1|Dragon Skater Kniebeugen lvl 2|Dragon Kniebeugen|Unterstützte Dragon Kniebeugen|Unterstützte Sissy Kniebeugen|Ungleiche Klimmzüge lvl 1|Ungleiche Klimmzüge lvl 3|Ungleiche Klimmzüge lvl 4|Ungleiche Negative Klimmzüge|Fußgelenkbeuge|Elbow Press|False Grip Rudern|False Grip Rudern + Transition lvl 2|False Grip Klimmzüge|Semi False Grip Rudern|Into The Bridge lvl 3|Compressions|Compressions Gespreizt lvl 1|Compressions Gespreizt lvl 2|Compressions Gespreizt lvl 3|Kniesitz Stretch lvl 1|Kniesitz Stretch lvl 2|Butterfly Reverse|Knie CARs|Knie CARs im Spagat|Good Morning Statisch|Good Morning Gespreizt Statisch|Good Morning Touches|Good Mornings lvl 1|Good Mornings lvl 2|Good Mornings Gespreizt lvl 1|Good Mornings Gespreizt lvl 2|90 90 Good Mornings lvl 2|Spinal Wave Good Mornings|Pancake Good Mornings lvl 1|Pancake Good Mornings lvl 2|Pancake Good Mornings Erhöht lvl 3|Vorgebeugtes Rudern|Vorgebeugtes Rudern mit Band lvl 1|Vorgebeugtes Rudern mit Band lvl 2|Vorgebeugtes Rudern mit Band lvl 3|Hängendes Knieheben|Hängendes Knieheben lvl 1|Hängendes Knieheben lvl 2|Negatives Hängendes Beinheben|Explosive Klimmzüge|Einbeiniges Kreuzheben|Einbeiniges Kreuzheben lvl 2|Rumänisches Kreuzheben|Sumo Kreuzheben|Schweizer Handstand|Schweizer Handstand Raises lvl 1|Schweizer Handstand Raises lvl 3|Gesprungene Ausfallschritte|Gesprungene Ausfallschritte lvl 2|Sprossenwand Halten|Zwiegriff Klimmzüge lvl 1|Hold + Rotation|Klimmzüge|Klimmzüge zur Brust|Klimmzüge + Transition|Klimmzüge + Unterstützte Transition|Ristgriff Klimmzüge mit Gewicht|Ristgriff Klimmzüge mit Band lvl 2|Ristgriff Klimmzüge mit Band lvl 3|Typewriter Klimmzüge|Bogenschütze Klimmzüge|Einarmige Klimmzüge|Halbe Sturzhang Klimmzüge|Halbe Sturzhang Klimmzüge Gehockt|Sturzhang Klimmzüge Gehockt|Sturzhang Rudern mit Hüftknick|Unterstützte Klimmzüge + Beugehang|Hocke zu Kniesitz lvl 2|Vierfüßler Seitliches Beinheben|Vierfüßler Seitheben|Vierfüßler Hüft CARs|Vierfüßler Rotation|Vierfüßlerstand lvl 1|Seitheben mit Band lvl 1|Boat Lift|Seitrotation lvl 1|Seitrotation lvl 2|Einarmige Liegestütze|Unterstützte Aufzüge|Aufzüge|Negative Aufzüge|Hip Plane lvl 2|Sit Downs|Hang Rücklings|Brücke|Bridge Press|Bridge Press Erhöht|Pancake|Pancake Kreise|Pancake Seitbeuge|Pike Ups lvl 2|Flag Plank|Flag Kick Ups|Flag Kick Ups Gespreizt|45 Grad Flag|45 Grad Flag lvl 2|45 Grad Flag lvl 3|Tiefe Flag|Handstand|Handstand Gespreizt|Handstand Ups Gespreizt|Handstand Slides|Handstand Liegestütze|Wand Handstand Vorlings|Unterstützte Handstand Shrugs|Unterstütztes Handstand Schulter Tippen|Fersensitz zu Handstand lvl 1|Fersensitz zu Handstand lvl 2|Fersensitz zu Pike|Frosch|Frosch zu Handstand|Frosch Sitz Statisch|Frosch Sitz Dynamisch|L zu Handstand|Hase + L|Liegende Klimmzüge|Sumo Kreuzheben|Rollout Hold lvl 1|Rollout Hold lvl 2|Schulterblatt Rudern|Unterstützter Hang|Kammgriff Rudern|Kammgriff Rudern Angewinkelte Beine|Stütz|Stütz RTO|Tiefe Hocke + Kniedruck|Tiefe Hocke mit Gewicht|Tiefe Hocke mit Kettle Bell|Unterstützte Tiefe Hocke|Ausfallschritte|Ausfallschritte mit Gewicht|Ausfallschritte Reverse Alternierend|Ausfallschritt + Rotation|Unterstützte Ausfallschritte lvl 1|Unterstützte Ausfallschritte lvl 2|Curtsey Ausfallschritte|Wechselnder Herabschauender Hund|Herabschauender Hund|Y-Rudern|Y Raises|Anteversion mit Band|Anteversion Protraktion mit Band|Kleines Rad|Großes Rad|Bein Curls lvl 1|Bein Curls lvl 2|Bein Curls Einbeinig|Ham Curls Einbeinig|Unterarmstretch Extension|Kopf Rotation|Kopfkreise Sagital|Handgelenk Achterrotation|Handgelenkslinien|Schulterlinien|Table Rocks|Sitzende Vorbeuge Statisch|Sitzende Vorbeuge Dynamisch|Sitzende Vorbeuge mit Gewicht|Stehende Rückbeuge|Rückbeuge Gespreizt|Hüft CARs|LWS CARs|Hüftzüge|Bird Dog|Superman Rocks|Liegendes Beinheben|Einbeiniges Beinheben|Beinheben Diagonal|Beinschwünge Frontal|Gesprungene Bar Muscle Ups|Bar Muscle Ups lvl 1|Bar Muscle Ups lvl 2|Bar Muscle Ups mit Band lvl 1|Bar Muscle Ups mit Band lvl 2|Negative Bar Muscle Ups|Clean|Unterstützte Tiefe Hocke|Schwimmer|Windmill lvl 1|Sitzende Vorbeuge Dynamisch|Klimmzüge zur Brust|Sit Ups|Unterstützte Transition|Kniebeugen mit Gewicht|Liegendes Hüfte Öffnen lvl 1|Plank Switches|Überkopf Carry Einarmig|Suitcase Carry Einarmig|Frontrack Carry|Farmers Carry|Einarmige Klimmzüge|Beugehang lvl 1|Beugehang lvl 3|Unterstützter Beugehang|Unterstützter Einarmiger Beugehang|Winkelhang lvl 2|Wall Slides|Schneidersitz zu 90 90|90 90 lvl 2|90 90 + Abheben|Spagat Slides|Aktiver Spagat|Spagat|Diagonal Stretch lvl 1|Lat Stretch|Hamstring Walk|Tib Raises|Schulter Drücken|Schulter Drücken mit Band lvl 1|Schulter Drücken mit Band lvl 2|Schulter Drücken mit Band lvl 3|Skorpion|Armkreise mit Band lvl 1|Armkreise Vorwärts|Armkreise Rückwärts|Ellenbogen Kreise|Hüftkreise|Knieheben|Kniehub|Skull Crushers|Seitbeuge im Seitstand|Scissor Kicks|Liegestütze Hohe Position|Einbeinige Hip Thrusts|Kniendes Hüftstrecken|Einarmiges Rudern|Jefferson Curls|Jefferson Curl + Tiefe Hocke|Raupe|Bankdrücken|Floor Press|Krabbe|Pike Schulter Tippen|Schulter Tippen|APT zu PPT|Verwringung|Schiffchen lvl 1|Schiffchen lvl 3|Typewriter Klimmzüge|Worlds Greatest Stretch|Pigeon Good Mornings|Wand Handstand Vorlings|Tiefe Hocke + Kniedruck|Liegende Klimmzüge|Sprossenwand Halten|Tiefe Hocke|Kammgriff Rudern Hohe Position|Schulterblatt Rudern Hohe Position|Bogenschütze Rudern Hohe Position|Bogenschütze Rudern|Liegestütze Erhöhte Füße|Schulter Drehungen|Sitzende Dips|Sitzende Dips Gestreckt|Planche Gehockt lvl 2|Planche Gehockt lvl 3|Tisch|Unterstützte Ristgriff Klimmzüge|Seitliches Beinheben Dynamisch|Negativer Schweizer Handstand|Into The Bridge lvl 1|Into The Bridge lvl 2|Lange Ausfallschritte|Tiefe Hocke + Rotation|Shrugs|Hocke + Knie zu Boden|Unterarmstretch Faust|Unterarmstretch Flexion|Wirbelsäulen CARs|Pancake Walk lvl 1|Pancake Walk lvl 2|Gesprungene Ausfallschritte lvl 1|Break Dancer|Negative Dips|Unterstützte Kniebeugen|Horse Stance Kniebeugen 7 Schritte|Horse Stance 7 Schritte|Hocke zu Kniesitz lvl 1|Pancake Good Mornings mit Gewicht|Jefferson Curls mit Gewicht|Bulgarische Dips|Überkopf Carry|Front Lever Pulls Gewinkelt Gespreizt|Hängendes Knieheben lvl 3|Pancake Good Mornings lvl 3|Handgelenk Kreise Vorne|Protraktion Retraktion|Seitheben|Ausfallschritte lvl 1|Ausfallschritte lvl 2|Ausfallschritte Alternierend|Beugehang lvl 2|Handgelenk Liegestütze lvl 2|Dips + Unterstützte Transition|Back Lever Einbeinig lvl 2|Pseudo Planche Liegestütze|Kniende Trizeps Extensions|Vierfüßlerstand lvl 2|Vierfüßlerstand lvl 3|Skin The Cat Klimmzüge|Pancake Good Mornings Erhöht lvl 1|Pancake Good Mornings Erhöht lvl 2|Ungleiche Klimmzüge lvl 2|Elbow Plank Reverse lvl 1|Brett|Spagat Twist|High Pulls mit Band lvl 1|High Pulls mit Band lvl 2|High Pulls mit Band lvl 3|Front Lever Pulls Gehockt lvl 1|Straddle Ups lvl 1|Hase|Negatives Beinheben|Negative Front Lever Gewinkelt Gespreizt|Liegendes Hüfte Öffnen lvl 2|Kopf CARs|Kniehub + Ausfallschritt|Rollouts Hohe Position|Dragon Flag Raises Gehockt lvl 1|Unterarmstütz|Negative Back Lever Gewinkelt|Umarmung und Streckung|Schräges Bankdrücken|Kosaken Hinsetzen|Taube|Bär Sitz|Unterstützter L-Sitz Einbeinig lvl 1|Hip Thrusts|Hip Thrusts mit Gewicht|Hip Thrusts Einbeinig mit Gewicht|Front Lever Gewinkelt Gespreizt|Schiffchen Wippe|Schiffchen lvl 2|Trizeps Extensions mit Band lvl 2|Trizeps Extensions lvl 2|Planche Einbeinig mit Band lvl 1|Planche Einbeinig mit Band lvl 4|Planche Gehockt mit Band lvl 1|Planche Gehockt mit Band lvl 3|Halber Handstand Liegestütz Gehockt|Diagonal Stretch lvl 2|Diagonal Stretch lvl 3|Klappmesser Einbeinig|Front Lever Rudern Gehockt lvl 1|Schmetterling|Schmetterling Rudern|Unterstützter L-Sitz Einbeinig Wechselnd lvl 2|Negative Einbeinige Kniebeugen|Schulter Drücken Alternierend|Rückbeuge|Unterstützte Rückbeuge|Unterstützte Rückbeuge Gespreizt|Liegender Handstand|Wechselndes Einarmiges Hängen|Side Plank lvl 1|Side Plank lvl 3|Side Plank Crunches lvl 2|Einbeiniges Kreuzheben lvl 1|Dips mit Band lvl 2|Dips mit Band lvl 3|Explodierende Ausfallschritte|Beinschwünge Seitlich|Armkreise mit Band lvl 2|Human Flag Gespreizt|Sitzende Klimmzüge|Faustliegestütze Geschlossen|Wiener Handstand|Planche Lean lvl 2|Planche Lean Füße Erhöht|Winkelhang lvl 1|Winkelhang lvl 3|Front Lever Gehockt lvl 1|Front Lever Gehockt lvl 2|Front Lever Einbeinig lvl 1|Back Lever Gehockt lvl 1|Back Lever Gehockt lvl 2|Back Lever Pulls Einbeinig|Beinbeuger Stretch|Toe Walk|Knie Wippe|Liegestütz Rücklings|Liegestütz Rücklings lvl 2|Einarmiger Beugehang|Arnold Press|Push Press|Superman|Wadenstretch|Kammgriff Rudern mit Gewicht|Außenrotation mit Band|Innenrotation mit Band|Liegestütz Elevation Depression lvl 2|Crunches|Heel Touches|Seitstand Good Mornings|Ring Kobra|Trizeps Stretch|False Grip Rudern Erhöht|False Grip Beugehang|Pull Rows|Frontrack Carry Einarmig|Unterstützte Kosaken Kniebeugen 5 Schritte|Klimmzüge mit Gewicht|Ellenbogenlinien|Knie im Spagat|Halo|Ham Curls|Pike Ups lvl 1|Katze Kuh|Kopenhagen Plank|Klimmzug Rudern|Hip Plane lvl 1|Unterstützter Handstand|Erschwerte Liegestütze mit Band lvl 3|Bar Muscle Ups mit Band lvl 3|Negative Ristgriff Klimmzüge|Liegende Hüftkreise lvl 2|Sturzhang Rudern|Schweizer Handstand Raises lvl 2|Hammer Curls|Hammer Curls Alternierend|Latissimus Ziehen|Kammgriff Klimmzüge mit Band lvl 1|Kammgriff Klimmzüge mit Band lvl 3|Ristgriff Klimmzüge mit Band lvl 1|Liegestütze Füße Erhöht|Sprinter Kreuzheben|Unterstützte Klimmzüge|L-Sit To Table Rocks|Skater Kniebeugen lvl 2|90 90 lvl 1`;

const uniq = [...new Set(NAMES.split('|').map(s => s.trim()).filter(Boolean))];

const has = (n, re) => re.test(n);
function category(n) {
  if (has(n, /Carry|Halo|Break Dancer/)) return 'Ganzkörper';
  if (has(n, /^Brett$|^Tisch$|^Hase$|Superman|Heel Touches|Crunches|Klappmesser|Kopenhagen/)) return 'Core';
  if (has(n, /Stretch|CARs|kreise|Kreise|Rotation|Pancake(?! Good)|Spagat|Fersensitz zu Pike|Kniesitz|90 90|Hund|Brücke|Rückbeuge|Vorbeuge|Tiefe Hocke|Jefferson|Statisch|Butterfly|Frosch Sitz|Spine Waves|Spinal Wave|Hüfte Öffnen|Table Rocks|^Kind$|Kopf|Seitbeuge|Verwringung|APT|Anteversion|linien|Worlds Greatest|Skorpion|Raupe|Wall Slides|Fußgelenk|Lat Stretch|Hamstring Walk|Unterarmstretch|Schneidersitz|Beinschwünge|Hocke zu Kniesitz|Seitrotation|Into The Bridge|Liegendes Hüfte|Achterrotation|Pigeon|Good Morning Touches|Hüftzüge|Taube|Katze Kuh|^Schmetterling$|Bär Sitz|Spagat Twist|Wadenstretch|Toe Walk|Knie Wippe|Umarmung|Drehungen|Protraktion|rotation|Ellenbogenlinien|Knie im Spagat|Hocke \+ Knie|Hocke zu|Pancake Walk|Unterstützte Rückbeuge|Kosaken Hinsetzen/)) return 'Mobility';
  if (has(n, /Kniebeug|Ausfallschritt|Split Squat|Kreuzheben|Wadenheben|Bein Curls|Ham Curls|Hip Thrust|Good Morning|Horse Stance|Hüftstreck|Tib Raises|Hip Raises|Bridge Press|Sit Downs|Kniehub|Jumping Jacks|Clean/)) return 'Beine';
  if (has(n, /Dragon Flag|Dragon Leg|L-Sitz(?! Klimm| Beuge)|V-Sitz|V Up|Compressions|Plank|Crunch|Knieheben|Beinheben|Sit Ups|Boat|Rollout|Mountain|Scissor|Windmill|Hip Plane|Schiffchen|Superman|Seitrotation|Straddle Ups|Pike Ups|Bird Dog|Schwimmer|Krabbe|Unterarmstütz/)) return 'Core';
  if (has(n, /Klimmz|Rudern|Lever|Hang|Hängen|Skin The Cat|Aufzüge|Aufschwünge|Curls|High Pulls|Pulls|Beugehang|Winkelhang|Shrugs|Y Raises|Bizeps|Rad$|Anristen|Affe|Sprossenwand|A Raises|Pull Rows|Latissimus|Schmetterling Rudern/)) return 'Zug';
  return 'Druck';
}
function equipment(n, cat) {
  const e = [];
  if (has(n, /^Kniebeugen$|Kniebeugen mit Gewicht|Kreuzheben(?! lvl)|Rumänisches|Sumo|Bankdrücken|Floor Press|Clean|Schulter Drücken$|Z Press|Rudern mit Gewicht|Jefferson Curls$|Schräges Bankdrücken|Push Press|Sprinter Kreuzheben|Hip Thrusts mit Gewicht/) && !has(n, /Einbeiniges Kreuzheben/)) e.push('Langhantel');
  if (has(n, /^Kniebeugen$|Kniebeugen mit Gewicht|Bankdrücken|Schulter Drücken$|Z Press|Rumänisches/)) e.push('Rack');
  if (has(n, /Bankdrücken|Bulgarian Split|Hip Thrust/)) e.push('Bank');
  if (has(n, /Halo|Arnold Press|Hammer Curls|Shrugs$|Seitheben$/)) e.push('Kurzhanteln');
  if (has(n, /Goblet|Kettle Bell/)) e.push('Kettlebell');
  if (has(n, /mit Gewicht|Carry|Bulgarian Split|^Bizeps Curls|Einarmige Bizeps|Bizeps Hugs|Skull Crushers|Einbeiniges Kreuzheben|Einarmiges Rudern|Pelikan/) && !e.includes('Langhantel') && !has(n, /Klimmzüge mit Gewicht|Dips mit Gewicht/)) e.push('Kurzhanteln');
  if (has(n, /Klimmzüge mit Gewicht|Dips mit Gewicht|Liegestütze mit Gewicht|Erhöhte Füße mit Gewicht/)) e.push('Gewichtsweste');
  if (has(n, /Band/)) e.push('Band');
  if (has(n, /Straight Bar|Bar Muscle|Typewriter|Sprossenwand|Human Flag|45 Grad Flag|Flag Kick|Tiefe Flag|Hang Rücklings/)) e.push('Stange');
  else if (cat === 'Zug' && !has(n, /Band|Bizeps Curls|Hammer Curls|Shrugs|Halo|Bizeps Hugs|Einarmige Bizeps|Pelikan|Y Raises|Einarmiges Rudern|Rudern mit Gewicht|A Raises|Affe/)) e.push('Turnringe');
  else if (has(n, /Dips|Muscle Ups|Stütz$|Stütz RTO|L-Sitz|Bulgarische Liegestütze|Transition|Aufschwünge|Skin The Cat|Bein Curls|Ham Curls|Rollout|Kleines Rad|Großes Rad|Hängendes|Negatives Hängendes|Elbow Press|Faustliegestütze|Planche Gehockt mit|Dragon Press/) && !has(n, /Straight Bar|Bar Muscle|Unterstützter L-Sitz/)) e.push('Turnringe');
  if (has(n, /Bein Curls|Ham Curls/)) e.push('Fußschlaufen');
  if (cat === 'Mobility' || has(n, /Plank|Dragon Flag|Sit Ups|Hip Raises|Boat|Bird Dog|Superman|Schwimmer/)) e.push('Matte');
  return [...new Set(e)];
}
function isTimed(n) {
  if (has(n, /Pulls|Raises|Ups|Klimmz|Liegest|Rudern|Kreise|CARs|Slides|Switches|Walk|Schwimmer|Rocks|Kicks|Crunch|Tippen|Shrugs|Dynamisch|Schwünge|Good Mornings|Waves|Transition|Rotation$|Curls|Press|Abheben|Lift|Rad$|Kniebeugen|Steps|Schritte$/)) {
    if (!has(n, /Statisch|Halten|Hold/)) return false;
  }
  return has(n, /^Brett$|^Tisch$|Kopenhagen|Hold|Halten|Hang$|Hang Rücklings|Hängen$|Statisch|Front Lever(?! Pulls)|Back Lever(?! Pulls)|Planche(?! Lean)|Planche Lean|L-Sitz(?! Klimm)|V-Sitz Gehockt|Plank$|Side Plank lvl|Elbow Plank|Flag Plank|^Handstand$|Handstand Gespreizt|Wand Handstand|Stretch|Aktiver Spagat|^Spagat$|Beugehang|Winkelhang|^Stütz$|45 Grad Flag|Human Flag$|Tiefe Flag|Carry|^Kind$|Tiefe Hocke|Schweizer Handstand$|Brücke|Pancake$|Vorbeuge|Herabschauender Hund$|Frosch Sitz Statisch|Passiver Hang|Unterstützter Hang|Einarmiges Hängen|Kniesitz|90 90 lvl|Sprossenwand/);
}
const MUSC = {
  Beine: ['Beinstrecker', 'Gesäß', 'Beinbeuger'],
  Zug: ['Latissimus', 'Oberer Rücken', 'Bizeps'],
  Druck: ['Brust', 'Schultern', 'Trizeps'],
  Core: ['Bauch', 'Hüftbeuger', 'Seitliche Bauchmuskeln'],
  Mobility: ['Hüfte', 'Unterer Rücken', 'Beinbeuger'],
  Ganzkörper: ['Unterarme', 'Bauch', 'Oberer Rücken'],
};
function muscles(n, cat) {
  if (has(n, /Wadenheben|Fußgelenk/)) return ['Waden'];
  if (has(n, /Tib Raises/)) return ['Schienbein'];
  if (has(n, /Kreuzheben|Good Morning|Bein Curls|Ham Curls|Jefferson|Hamstring/)) return ['Beinbeuger', 'Gesäß', 'Unterer Rücken'];
  if (has(n, /Hip Thrust|Hüftstreck|Hip Raises|Bridge Press/)) return ['Gesäß', 'Beinbeuger'];
  if (has(n, /Kosaken|Horse Stance|Curtsey/)) return ['Beinstrecker', 'Adduktoren', 'Gesäß'];
  if (has(n, /Bizeps|Pelikan|Hammer Curls/)) return ['Bizeps', 'Unterarme'];
  if (has(n, /Shrugs/)) return ['Oberer Rücken', 'Nacken'];
  if (has(n, /Trizeps|Skull|Elbow Press/)) return ['Trizeps'];
  if (has(n, /Front Lever/)) return ['Latissimus', 'Bauch', 'Oberer Rücken'];
  if (has(n, /Back Lever|Skin The Cat/)) return ['Schultern', 'Bizeps', 'Brust', 'Unterer Rücken'];
  if (has(n, /Planche/)) return ['Schultern', 'Brust', 'Trizeps', 'Bauch'];
  if (has(n, /Handstand|Pike|Schulter Drücken|Z Press|Seitheben|Wall Walks/)) return ['Schultern', 'Trizeps', 'Oberer Rücken'];
  if (has(n, /Dips/)) return ['Brust', 'Trizeps', 'Schultern'];
  if (has(n, /Muscle Up/)) return ['Latissimus', 'Brust', 'Trizeps', 'Bizeps'];
  if (has(n, /Human Flag|45 Grad Flag|Flag Plank|Tiefe Flag|Flag Kick|Side Plank|Seit/)) return ['Seitliche Bauchmuskeln', 'Schultern', 'Latissimus'];
  if (has(n, /Spagat|Pancake|Butterfly|Frosch/)) return ['Adduktoren', 'Beinbeuger', 'Hüfte'];
  if (has(n, /Schulterkreise|Armkreise|Wall Slides|Schulterlinien|Anteversion|Lat Stretch/)) return ['Schultern', 'Oberer Rücken'];
  if (has(n, /Handgelenk|Unterarm/)) return ['Unterarme'];
  if (has(n, /Kopf/)) return ['Nacken'];
  return MUSC[cat];
}

/* Ausführungs-Texte (eigene, nachempfundene Beschreibungen) */
const CUES = {
  'Kniebeugen': ['Lege die Langhantel im Rack auf den oberen Trapezmuskel und greife sie etwas breiter als schulterbreit', 'Stabilisiere die Schultern, indem du die Stange aktiv nach unten in den Nacken ziehst', 'Hebe die Hantel mit festem Rumpf aus dem Rack und gehe einen kleinen Schritt zurück', 'Stelle die Füße hüft- bis schulterbreit, Fußspitzen leicht nach außen', 'Atme tief in den Bauch, spanne den Rumpf an und beuge gleichzeitig Hüfte und Knie', 'Die Knie zeigen in Richtung der Fußspitzen, die Fersen bleiben am Boden', 'Gehe so tief, wie du einen neutralen Rücken halten kannst, und drücke dich kraftvoll nach oben'],
  'Rumänisches Kreuzheben': ['Starte im hüftbreiten Stand', 'Greife die Langhantel schulterbreit', 'Hebe die Langhantel mit Rumpf- und Gesäßspannung aus dem Rack und gehe einen Schritt zurück', 'Schraube die Füße in den Boden, sodass deine Knie nach außen zeigen', 'Halte die Schulterblätter hinten unten', 'Schiebe die Hüfte unter maximaler Spannung nach hinten und führe die Stange nah am Körper nach unten', 'Der Oberkörper bleibt gerade, die Knie nur leicht gebeugt, der Kopf in Verlängerung der Wirbelsäule', 'Ziehe das Gewicht über die Hüftstreckung wieder hoch', 'Das Trainingsgewicht ist die Summe aus Stange und Scheiben'],
  'Bulgarian Split Squats': ['Stelle den hinteren Fuß mit dem Spann auf eine Bank', 'Halte in jeder Hand eine Kurzhantel, Arme lang', 'Der vordere Fuß steht so weit vorne, dass das Knie über dem Mittelfuß bleibt', 'Senke dich kontrolliert ab, bis das hintere Knie fast den Boden berührt', 'Drücke dich über die ganze vordere Fußsohle wieder hoch', 'Wiederhole alle Wiederholungen, dann Seitenwechsel'],
  'Einbeinige Hip Thrusts': ['Lehne den oberen Rücken an eine Bank', 'Ein Fuß steht fest am Boden, das andere Bein ist angewinkelt in der Luft', 'Kippe das Becken leicht nach hinten und spanne das Gesäß', 'Strecke die Hüfte vollständig, bis Knie, Hüfte und Schultern eine Linie bilden', 'Halte oben kurz und senke kontrolliert ab'],
  'Klimmzüge': ['Greife die Ringe schulterbreit und hänge mit gestreckten Armen', 'Ziehe die Schulterblätter nach hinten unten', 'Spanne Bauch und Gesäß, die Beine bleiben geschlossen', 'Ziehe dich hoch, bis das Kinn über den Ringen ist', 'Drehe die Ringe dabei leicht nach außen', 'Lass dich kontrolliert in den vollständigen Hang ab'],
  'Dips': ['Stütze dich mit gestreckten Armen auf den Ringen, Ringe eng am Körper', 'Drehe die Ringe leicht nach außen und ziehe die Schultern nach unten', 'Beuge die Arme und lehne den Oberkörper leicht nach vorne', 'Gehe so tief, bis die Schultern unter den Ellenbogen sind', 'Drücke dich zurück in den stabilen Stütz'],
  'Liegestütze': ['Hände schulterbreit, Finger zeigen nach vorne', 'Körper bildet eine Linie von Kopf bis Ferse', 'Ellenbogen zeigen ca. 45° nach hinten', 'Senke die Brust bis knapp über den Boden', 'Drücke dich hoch und schiebe oben die Schultern aktiv nach vorne'],
  'Front Lever Gewinkelt': ['Hänge an den Ringen mit gestreckten Armen', 'Ziehe die Schulterblätter nach hinten unten und drücke die gestreckten Arme Richtung Hüfte', 'Ziehe die Knie zur Brust und kippe den Körper waagerecht', 'Öffne die Hüfte, sodass Oberschenkel und Oberkörper eine Linie bilden, Unterschenkel bleiben angewinkelt', 'Halte die Position mit festem Bauch'],
  'Front Lever Gespreizt': ['Starte aus dem Hang und ziehe dich mit gestreckten Armen in die Waagerechte', 'Spreize die gestreckten Beine weit, um den Hebel zu verkürzen', 'Hüfte bleibt gestreckt, Becken leicht nach hinten gekippt', 'Halte Schultern tief und Arme komplett gestreckt'],
  'Planche Lean lvl 1': ['Starte im Liegestütz, Finger zeigen nach außen oder hinten', 'Schiebe die Schultern weit nach vorne vor die Hände', 'Die Arme bleiben gestreckt, die Schulterblätter weit auseinander', 'Halte den Körper wie im Hollow Body'],
  'L-Sitz': ['Stütze dich mit gestreckten Armen auf den Ringen', 'Drücke die Schultern weit nach unten', 'Hebe die gestreckten Beine bis sie parallel zum Boden sind', 'Zehenspitzen strecken, Knie durchdrücken'],
  'Muscle Ups': ['Greife die Ringe im False Grip', 'Ziehe dich explosiv bis zur Brust hoch', 'Kippe den Oberkörper schnell über die Ringe (Transition)', 'Drücke dich aus der tiefen Dip-Position in den Stütz'],
  'Bein Curls lvl 2': ['Lege die Fersen in die Fußschlaufen der Ringe', 'Hebe die Hüfte, Körper in einer Linie', 'Ziehe die Fersen Richtung Gesäß, ohne die Hüfte abzusenken', 'Strecke die Beine kontrolliert wieder'],
  'Einbeiniges Wadenheben': ['Stelle dich mit dem Fußballen auf eine Erhöhung', 'Halte dich für die Balance leicht fest', 'Senke die Ferse so tief wie möglich ab', 'Drücke dich maximal auf die Zehenspitzen und halte oben kurz'],
  'Worlds Greatest Stretch': ['Mache einen großen Ausfallschritt nach vorne', 'Setze die gegenüberliegende Hand neben den vorderen Fuß', 'Drehe den Oberkörper auf und strecke den Arm zur Decke', 'Wechsle fließend die Seiten'],
  'Jefferson Curl + Tiefe Hocke': ['Rolle die Wirbelsäule Wirbel für Wirbel nach unten ab', 'Lasse die Arme locker hängen', 'Sinke unten in eine tiefe Hocke', 'Richte dich aus der Hocke langsam wieder auf'],
  'Handstand': ['Setze die Hände schulterbreit auf, Finger gespreizt', 'Schwinge kontrolliert in den Handstand', 'Drücke dich aktiv aus den Schultern zur Decke', 'Spanne Bauch und Gesäß, Blick zwischen die Hände'],
  'Pancake': ['Setze dich mit weit gegrätschten, gestreckten Beinen hin', 'Kippe das Becken nach vorne', 'Lege den Oberkörper mit langem Rücken Richtung Boden', 'Atme ruhig und sinke mit jeder Ausatmung tiefer'],
  'Dragon Flag': ['Lege dich auf eine Bank und greife hinter dem Kopf fest', 'Hebe den gestreckten Körper auf die oberen Schultern', 'Senke den Körper als gerade Linie kontrolliert ab', 'Hüfte nicht abknicken'],
};
const CAT_CUES = {
  Beine: ['Stelle die Füße stabil auf und schraube sie leicht in den Boden', 'Halte den Rumpf während der gesamten Bewegung angespannt', 'Die Knie folgen der Richtung der Fußspitzen', 'Bewege dich kontrolliert nach unten und kraftvoll nach oben'],
  Zug: ['Beginne mit aktiven Schultern: Schulterblätter nach hinten unten', 'Spanne Bauch und Gesäß, der Körper bleibt stabil', 'Ziehe mit den Ellenbogen, nicht mit den Händen', 'Führe die Bewegung vollständig und kontrolliert aus'],
  Druck: ['Baue Ganzkörperspannung auf, der Körper bildet eine Linie', 'Halte die Schultern weg von den Ohren', 'Senke dich kontrolliert ab und drücke dich gleichmäßig hoch', 'Atme beim Drücken aus'],
  Core: ['Kippe das Becken leicht nach hinten, der untere Rücken bleibt stabil', 'Atme gleichmäßig weiter, auch unter Spannung', 'Bewege dich langsam und ohne Schwung', 'Beende den Satz, sobald die Technik nachlässt'],
  Mobility: ['Bewege dich langsam in die Endposition', 'Atme ruhig und tief', 'Gehe nur so weit, wie du ohne Schmerz kommst', 'Halte oder wiederhole kontrolliert und entspannt'],
  Ganzkörper: ['Greife das Gewicht fest', 'Stehe aufrecht mit fester Körpermitte', 'Gehe mit kurzen, kontrollierten Schritten', 'Schultern bleiben tief und stabil'],
};

const EX = {};
uniq.forEach(name => {
  const cat = category(name);
  const timed = isTimed(name) || (cat === 'Mobility' && !has(name, /CARs|kreise|Kreise|Waves|Rocks|Good Morning|Slides|Rotation|Curl|Walk|Schwünge|Raupe|Wall Slides|Dynamisch|Abheben|zu |Seitbeuge|Skorpion|Verwringung|APT|Anteversion|Hund$|Worlds|linien|Hüftzüge|Pigeon|Into The|rotation|Drehungen|Protraktion|Walk|Wippe|Twist|Kuh|Umarmung|Hinsetzen|Knie zu Boden|Rotation/));
  const eq = equipment(name, cat);
  EX[name] = {
    id: name, name, cat, timed, eq,
    muscles: muscles(name, cat),
    weighted: eq.some(e => ['Langhantel', 'Kurzhanteln', 'Kettlebell', 'Gewichtsweste'].includes(e)),
    unilateral: has(name, /Einbeinig|Einarmig|Bulgarian|Ausfallschritt|Kosaken|Einarmiges|Einbeiniges|Skater|Curtsey|Suitcase|Überkopf Carry/),
    cues: CUES[name] || CAT_CUES[cat],
  };
});

/* Progressionsketten: leichter ↔ schwerer */
const CHAINS = [
  ['Front Lever Gehockt lvl 1', 'Front Lever Gehockt lvl 2', 'Front Lever Gewinkelt', 'Front Lever Gewinkelt Gespreizt', 'Front Lever Gespreizt', 'Front Lever Einbeinig lvl 1', 'Front Lever Einbeinig lvl 2', 'Front Lever'],
  ['Negative Front Lever Gehockt lvl 2', 'Negative Front Lever Gewinkelt', 'Negative Front Lever Gespreizt', 'Negative Front Lever Einbeinig'],
  ['Front Lever Pulls Gewinkelt', 'Front Lever Pulls Gespreizt', 'Front Lever Pulls Einbeinig'],
  ['Back Lever Gehockt lvl 1', 'Back Lever Gehockt lvl 2', 'Back Lever Gehockt lvl 3', 'Back Lever Gewinkelt Gespreizt', 'Back Lever Gespreizt', 'Back Lever Einbeinig lvl 1', 'Back Lever Einbeinig lvl 2', 'Back Lever'],
  ['Unterstützte Back Lever Pulls Gehockt lvl 1', 'Back Lever Pulls Gehockt lvl 1', 'Back Lever Pulls Gehockt lvl 2', 'Back Lever Pulls Gewinkelt', 'Back Lever Pulls Gewinkelt Gespreizt', 'Back Lever Pulls'],
  ['Planche Lean lvl 1', 'Planche Lean lvl 2', 'Planche Gehockt lvl 1', 'Planche Gehockt lvl 2', 'Planche Gehockt lvl 3', 'Planche Gespreizt', 'Planche Einbeinig lvl 2', 'Planche'],
  ['Unterstützter L-Sitz Gehockt', 'Unterstützter L-Sitz', 'L-Sitz Gehockt', 'L-Sitz Einbeinig', 'L-Sitz', 'V-Sitz Gehockt'],
  ['Unterstützter Hang', 'Passiver Hang', 'Schulterblatt Klimmzüge lvl 1', 'Schulterblatt Klimmzüge lvl 2', 'Einarmige Schulterblatt Klimmzüge'],
  ['Unterstützte Klimmzüge', 'Negative Ristgriff Klimmzüge', 'Klimmzüge', 'Klimmzüge zur Brust', 'Explosive Klimmzüge', 'Typewriter Klimmzüge', 'Bogenschütze Klimmzüge', 'Einarmige Klimmzüge'],
  ['Unterstützte Kammgriff Klimmzüge', 'Negative Kammgriff Klimmzüge', 'Kammgriff Klimmzüge', 'Kammgriff Klimmzüge mit Gewicht'],
  ['Kniende Liegestütze', 'Negative Liegestütze', 'Liegestütze', 'Diamant Liegestütze', 'Bogenschütze Liegestütze', 'Einarmige Liegestütze'],
  ['Unterstützte Dips + Stütz', 'Negative Dips', 'Dips', 'Tiefe Dips', 'Dips mit Gewicht'],
  ['Liegende Klimmzüge', 'Rudern', 'False Grip Rudern', 'Rudern mit Gewicht'],
  ['Unterstützte Muscle Ups', 'Negative Muscle Ups', 'Muscle Ups'],
  ['Unterstützte Einbeinige Kniebeugen', 'Einbeinige Kniebeuge Statisch', 'Einbeinige Kniebeugen', 'Erhöhte Einbeinige Kniebeugen'],
  ['Unterstützte Dragon Kniebeugen', 'Dragon Skater Kniebeugen lvl 1', 'Dragon Skater Kniebeugen lvl 2', 'Dragon Kniebeugen'],
  ['Dragon Flag Gehockt lvl 1', 'Dragon Flag Gehockt lvl 2', 'Negative Dragon Flag', 'Einbeinige Dragon Flag', 'Dragon Flag'],
  ['Wand Handstand Vorlings', 'Handstand Gespreizt', 'Handstand', 'Handstand Liegestütze'],
  ['Unterstützte Skin The Cat lvl 1', 'Unterstützte Skin The Cat lvl 2', 'Skin The Cat Gehockt', 'Skin The Cat'],
  ['Flag Plank', '45 Grad Flag lvl 2', '45 Grad Flag lvl 3', '45 Grad Flag', 'Human Flag'],
  ['Kniesitz Stretch lvl 1', 'Kniesitz Stretch lvl 2', 'Spagat Slides', 'Aktiver Spagat', 'Spagat'],
  ['Pike Liegestütze', 'Erhöhte Pike Liegestütze', 'Halber Handstand Liegestütz', 'Handstand Liegestütze'],
  ['Unterstützte Kosaken Kniebeugen', 'Kosaken Kniebeugen', 'Kosaken Kniebeugen Erhöht', 'Kosaken Kniebeugen mit Gewicht'],
  ['Hängendes Knieheben lvl 1', 'Hängendes Knieheben lvl 2', 'Hängendes Knieheben lvl 3', 'Negatives Hängendes Beinheben', 'Dragon Leg Raises'],
  ['Bein Curls lvl 1', 'Bein Curls lvl 2', 'Bein Curls Einbeinig'],
  ['Wadenheben', 'Einbeiniges Wadenheben', 'Einbeiniges Wadenheben mit Gewicht'],
];
// automatische lvl-Familien
const fam = {};
uniq.forEach(n => { const m = n.match(/^(.*) lvl (\d)$/); if (m) (fam[m[1]] = fam[m[1]] || []).push([+m[2], n]); });
Object.values(fam).forEach(a => { if (a.length > 1) CHAINS.push(a.sort((x, y) => x[0] - y[0]).map(x => x[1])); });
CHAINS.forEach(c => c.forEach(n => { if (!EX[n]) console.warn('fehlt', n); }));

/* Workouts:  [Übung, Sätze, Wdh/Sek max, min, kg] */
const W = (id, name, sub, group, level, min, pose, list, extra = {}) => ({
  id, name, sub, group, level, min, pose,
  ex: list.map(([e, s, mx, mn, kg, o]) => ({ ex: e, sets: s, max: mx, min: mn ?? mx, kg: kg || 0, ...(o || {}) })), ...extra,
});
const WORKOUTS = [
  W('beine-gewichte', 'Beintraining mit Gewichten', 'Langhantel, Kurzhantel, volle Kraft.', 'style', 'Elite', 70, 'squat', [
    ['Kniebeugen', 3, 8, 6, 60], ['Rumänisches Kreuzheben', 3, 8, 6, 60], ['Bulgarian Split Squats', 4, 11, 9, 12], ['Einbeinige Hip Thrusts', 2, 16, 16], ['Bein Curls lvl 2', 2, 13, 11], ['Einbeiniges Wadenheben', 3, 17, 15]]),
  W('beine-kg', 'Beintraining Körpergewicht', 'Einbeinig, kontrolliert, überall machbar.', 'style', 'Fortgeschritten', 45, 'pistol', [
    ['Einbeinige Kniebeugen', 3, 8, 6], ['Bulgarian Split Squats', 3, 12, 10], ['Kosaken Kniebeugen', 3, 10, 8], ['Bein Curls lvl 1', 3, 12, 10], ['Einbeiniges Wadenheben', 3, 20, 15], ['Tib Raises', 2, 20, 15]]),
  W('calisthenics', 'Calisthenics', 'Ziehen, drücken, halten.', 'style', 'Fortgeschritten', 50, 'pull', [
    ['Klimmzüge', 3, 8, 6], ['Dips', 3, 10, 8], ['Liegende Klimmzüge', 3, 12, 10], ['Pike Liegestütze', 3, 10, 8], ['L-Sitz Gehockt', 3, 20, 15], ['Hängendes Knieheben lvl 1', 3, 12, 10]]),
  W('cali-gewichte', 'Calisthenics mit Gewichten', 'Zusatzgewicht für maximale Kraft.', 'style', 'Elite', 70, 'dip', [
    ['Ristgriff Klimmzüge mit Gewicht', 3, 6, 5, 10], ['Dips mit Gewicht', 3, 8, 6, 15], ['Rudern mit Gewicht', 3, 10, 8, 10], ['Liegestütze mit Gewicht', 3, 12, 10, 10], ['Bizeps Curls', 2, 12, 10, 12], ['Skull Crushers', 2, 12, 10, 10]]),
  W('ringtraining', 'Ringtraining', 'Stabilität und Kontrolle an den Ringen.', 'style', 'Profi', 45, 'support', [
    ['Muscle Ups', 4, 5, 3], ['Dips', 3, 10, 8], ['Skin The Cat', 3, 5, 3], ['False Grip Rudern', 3, 10, 8], ['L-Sitz', 3, 15, 10], ['Bulgarische Liegestütze', 3, 10, 8]]),
  W('mobility', 'Mobility', 'Hüfte, Wirbelsäule und Schultern öffnen.', 'style', 'Fortgeschritten', 35, 'stretch', [
    ['Worlds Greatest Stretch', 2, 6, 6], ['Jefferson Curl + Tiefe Hocke', 2, 45, 45], ['Pancake', 2, 45, 45], ['Kosaken Kniebeugen', 2, 10, 8], ['Spagat Slides', 2, 10, 8], ['Hüft CARs', 2, 5, 5], ['Tiefe Hocke + Kniedruck', 2, 45, 45], ['Brücke', 2, 30, 30]], { noWarmup: true }),
  W('bodyweight', 'Bodyweight', 'Ganzkörper ohne Geräte.', 'style', 'Einsteiger', 30, 'push', [
    ['Liegestütze', 3, 12, 8], ['Liegende Klimmzüge', 3, 12, 8], ['Gesprungene Kniebeugen', 3, 12, 10], ['Ausfallschritte', 3, 12, 10], ['Side Plank lvl 2', 2, 30, 30], ['Bird Dog', 2, 10, 10]]),
  // Skills
  W('front-lever', 'Front Lever', '', 'skill', 'Profi', 25, 'lever', [
    ['Front Lever Gewinkelt', 3, 7, 6], ['Front Lever Gespreizt', 2, 7, 6], ['Front Lever Pulls Einbeinig', 2, 6, 5], ['Schulterblatt Klimmzüge lvl 2', 1, 7, 7]]),
  W('planche', 'Planche', '', 'skill', 'Profi', 20, 'planche', [
    ['Planche Lean lvl 1', 3, 20, 15], ['Planche Gehockt lvl 1', 3, 10, 8], ['Protrahierter Liegestütz', 3, 10, 8], ['Handgelenk Liegestütze lvl 1', 2, 12, 10]]),
  W('einbeinige-kniebeuge', 'Einbeinige Kniebeuge', '', 'skill', 'Fortgeschritten', 15, 'pistol', [
    ['Unterstützte Einbeinige Kniebeugen', 3, 8, 6], ['Einbeinige Kniebeuge Statisch', 3, 20, 15], ['Erhöhte Einbeinige Kniebeugen', 2, 6, 5]]),
  W('spagat', 'Spagat', '', 'skill', 'Fortgeschritten', 25, 'split', [
    ['Kniesitz Stretch lvl 1', 2, 45, 45], ['Spagat Slides', 3, 10, 8], ['Aktiver Spagat', 3, 20, 15], ['Knie CARs im Spagat', 2, 5, 5]], { noWarmup: true }),
  W('dragon-flag', 'Dragon Flag', '', 'skill', 'Profi', 20, 'flag', [
    ['Dragon Flag Gehockt lvl 1', 3, 6, 5], ['Negative Dragon Flag', 3, 5, 3], ['Dragon Leg Raises', 3, 8, 6], ['Rollout Hold lvl 1', 2, 20, 15]]),
  W('dragon-kniebeuge', 'Dragon Kniebeuge', '', 'skill', 'Profi', 20, 'pistol', [
    ['Unterstützte Dragon Kniebeugen', 3, 8, 6], ['Dragon Skater Kniebeugen lvl 1', 3, 8, 6], ['Kosaken Kniebeugen', 2, 10, 8]]),
  W('handstand', 'Handstand', '', 'skill', 'Fortgeschritten', 20, 'handstand', [
    ['Wand Handstand Vorlings', 3, 45, 30], ['Unterstütztes Handstand Schulter Tippen', 3, 10, 8], ['Pike Liegestütze', 3, 10, 8], ['Handgelenk Liegestütze lvl 1', 2, 12, 10]]),
  W('back-lever', 'Back Lever', '', 'skill', 'Profi', 20, 'lever', [
    ['Back Lever Gehockt lvl 3', 3, 10, 8], ['Back Lever Gewinkelt Gespreizt', 3, 8, 6], ['Skin The Cat Gehockt', 3, 5, 4], ['Back Lever Pulls Gehockt lvl 1', 2, 6, 5]]),
  W('l-sitz', 'L-Sitz', '', 'skill', 'Einsteiger', 15, 'lsit', [
    ['Compressions', 3, 12, 10], ['L-Sitz Gehockt', 3, 20, 15], ['L-Sitz Einbeinig', 3, 15, 10], ['V-Sitz Raises Gehockt', 2, 10, 8]]),
  W('muscle-up', 'Muscle Up', '', 'skill', 'Profi', 25, 'pull', [
    ['Explosive Klimmzüge', 3, 6, 5], ['False Grip Klimmzüge', 3, 6, 5], ['Negative Muscle Ups', 3, 4, 3], ['Tiefe Dips', 3, 8, 6]]),
  W('human-flag', 'Human Flag', '', 'skill', 'Elite', 20, 'flag', [
    ['Flag Plank', 3, 20, 15], ['45 Grad Flag lvl 2', 3, 10, 8], ['Flag Kick Ups', 3, 6, 5]]),
  // Extratraining
  W('arm-pump', 'Arm-Pump', '', 'extra', 'Fortgeschritten', 20, 'curl', [
    ['Bizeps Curls', 3, 12, 10, 10], ['Skull Crushers', 3, 12, 10, 8], ['Einarmige Bizeps Curls', 2, 12, 10, 8], ['Trizeps Extensions', 3, 12, 10], ['Diamant Liegestütze', 2, 15, 10]]),
  W('bizeps-fokus', 'Bizeps-Fokus', '', 'extra', 'Fortgeschritten', 15, 'curl', [
    ['Kammgriff Klimmzüge', 3, 8, 6], ['Bizeps Curls Alternierend', 3, 12, 10], ['Bizeps Hugs', 2, 12, 10], ['Negative Pelikan Curls', 2, 5, 4]]),
  W('core', 'Core Killer', '', 'extra', 'Fortgeschritten', 15, 'lsit', [
    ['Hängendes Knieheben lvl 1', 3, 12, 10], ['Dragon Leg Raises', 3, 8, 6], ['Side Plank Crunches lvl 1', 2, 12, 10], ['Mountain Climbers lvl 1', 2, 20, 16], ['V Up Hold lvl 1', 2, 20, 15]]),
  W('schultern', 'Schulter-Fokus', '', 'extra', 'Einsteiger', 15, 'handstand', [
    ['Pike Liegestütze', 3, 10, 8], ['Schulter Drücken mit Band lvl 1', 3, 15, 12], ['Seitheben mit Band lvl 1', 3, 15, 12], ['Y Raises', 2, 12, 10], ['Wall Slides', 2, 12, 10]]),
];

const WARMUP = [
  ['Jefferson Curl + Tiefe Hocke', 45], ['Worlds Greatest Stretch', 45], ['Schulterkreise Vorwärts', 30],
  ['Hüftkreise', 30], ['Jumping Jacks', 40], ['Kosaken Kniebeugen', 40],
];
const EQUIPMENT = ['Turnringe', 'Fußschlaufen', 'Handgelenksbandagen', 'Stange', 'Band', 'Matte', 'Langhantel', 'Rack', 'Bank', 'Kurzhanteln', 'Kettlebell', 'Gewichtsweste'];

/* ---------- Klettern & Bouldern ----------
   Protokolle nach öffentlich beschriebenen Methoden (Lattice, Beastmaker/Grippy, Eva López, Eric/Cameron Hörst,
   Tyler Nelson, Emil Abrahamsson). Eigene Kurzbeschreibungen. */
const C = (name, o) => ({ name, cat: 'Klettern', timed: false, eq: [], muscles: ['Unterarme', 'Latissimus'], weighted: false, unilateral: false, ...o });
const HB = ['Hangboard'];
const hangCues = (grip, extra = []) => [`Griff: ${grip} – alle Finger gleichmäßig belastet, Daumen frei`, 'Schultern aktiv: Schulterblätter leicht nach unten ziehen, Ellenbogen minimal gebeugt', 'Langsam ins Hängen kommen (Füße erst nach und nach entlasten), kein Ruck', ...extra, 'Abbrechen, wenn sich die Griffposition verändert oder Finger aufgehen'];
const CLIMB = [
  C('Hängen am Henkel (Jug Hang)', { timed: true, eq: HB, cues: hangCues('großer Henkel / Jug', ['Locker atmen, Körper ruhig halten']) }),
  C('Max Hangs – Half Crimp', { timed: true, eq: HB, weighted: true, loadProg: true, cues: hangCues('Half Crimp (Zeige- bis Ringfinger ca. 90° im Mittelgelenk)', ['Last so wählen, dass noch 2–3 s Reserve bleiben (nicht bis zum Versagen)', 'Zusatzgewicht über Gurt/Weste, Entlastung über Seilzug (negative kg)']) }),
  C('Max Hangs – Open Hand', { timed: true, eq: HB, weighted: true, loadProg: true, cues: hangCues('Open Hand / Drag (Finger gestreckt, Handgelenk neutral)', ['Last so wählen, dass noch 2–3 s Reserve bleiben']) }),
  C('Max Hangs – Full Crimp', { timed: true, eq: HB, weighted: true, loadProg: true, cues: hangCues('Full Crimp (Daumen auf dem Zeigefinger) – nur gut aufgewärmt', ['Kurz und kontrolliert, nie bis zum Versagen']) }),
  C('Max Hangs Einarmig', { timed: true, eq: HB, weighted: true, loadProg: true, unilateral: true, cues: hangCues('Half Crimp oder Open Hand, eine Hand', ['Freie Hand ggf. an Schlinge zur Entlastung', 'Rumpf fest, nicht verdrehen']) }),
  C('Minimum Edge Hangs', { timed: true, eq: HB, cues: hangCues('kleinste Leiste, an der du ca. 15 s halten könntest', ['Nach Eva López: kürzer hängen als möglich (Reserve 3 s)', 'Fortschritt über kleinere Leiste statt Zusatzgewicht']) }),
  C('Repeaters 7/3 – Half Crimp', { eq: HB, weighted: true, loadProg: true, iv: { on: 7, off: 3 }, cues: hangCues('Half Crimp, ca. 20 mm', ['7 s hängen, 3 s Pause – 6 Wiederholungen = 1 Satz', 'Last bei ca. 60–80 % der Max-Hang-Last', 'Wenn die Hänge unter 5 s fallen: Satz beenden']) }),
  C('Repeaters 7/3 – Open Hand', { eq: HB, weighted: true, loadProg: true, iv: { on: 7, off: 3 }, cues: hangCues('Open Hand / Drag, ca. 20 mm', ['7 s hängen, 3 s Pause – 6 Wiederholungen = 1 Satz']) }),
  C('Intermittent Hangs 10/20', { eq: HB, weighted: true, loadProg: true, iv: { on: 10, off: 20 }, cues: hangCues('Half Crimp auf der Leiste, an der 10 s gerade gut gehen', ['10 s hängen, 20 s Pause, 4 Wiederholungen pro Satz (IntHangs nach Eva López)']) }),
  C('7/53 Hangs', { eq: HB, weighted: true, loadProg: true, iv: { on: 7, off: 53 }, cues: hangCues('Half Crimp, ca. 20 mm', ['7 s hängen, exakt 53 s Pause, 3 Hänge pro Satz (nach Hörst)', 'Last: so viel, wie du 10 s halten könntest', 'Wenn der letzte Satz nicht schwer ist: beim nächsten Mal 2–5 kg mehr']) }),
  C('Density Hangs – Half Crimp', { timed: true, eq: HB, weighted: true, loadProg: true, cues: hangCues('Half Crimp, 18–25 mm', ['Lange Hänge von 20–40 s bei moderater Last', 'Ziel: Belastbarkeit von Sehnen und Bindegewebe, nicht Versagen']) }),
  C('Density Hangs – Open Hand', { timed: true, eq: HB, weighted: true, loadProg: true, cues: hangCues('Open Hand, 18–25 mm', ['Lange Hänge von 20–40 s bei moderater Last']) }),
  C('Abrahangs', { eq: HB, iv: { on: 10, off: 20 }, cues: ['Sehr geringe Intensität: die Füße bleiben am Boden', 'Langsam Gewicht auf die Finger bringen, Last minimal halten', '10 s halten, 20 s Pause – Griffe reihum wechseln (Half Crimp 4 Finger, 3 vorn offen, mittlere 2 offen, vordere 2 offen, hintere 3 Half Crimp, 3 vorn Half Crimp)', 'Kann sehr häufig gemacht werden – nie intensiv werden lassen'] }),
  C('Sloper Hangs', { timed: true, eq: HB, weighted: true, loadProg: true, cues: hangCues('Sloper, Handgelenk über dem Griff', ['Viel Hautkontakt, Schultern tief']) }),
  C('Zweifinger-Hangs (Pockets)', { timed: true, eq: HB, weighted: true, loadProg: true, cues: hangCues('Zweifingerloch, Mittel- + Ringfinger oder Zeige- + Mittelfinger', ['Nur gut aufgewärmt, mit Entlastung beginnen']) }),
  C('Hangboard-Klimmzüge', { eq: HB, muscles: ['Latissimus', 'Bizeps', 'Unterarme'], cues: ['An großer Leiste oder Henkel hängen, Open Hand', 'Schultern aktivieren, dann sauber hochziehen bis das Kinn über der Leiste ist', 'Kontrolliert absenken, Finger bleiben in derselben Position'] }),
  C('Crimp Block Lift', { timed: true, eq: ['Lift-Block'], weighted: true, loadProg: true, unilateral: true, muscles: ['Unterarme'], cues: ['Block mit Gewicht zwischen den Füßen, Rücken gerade, Knie gebeugt', 'Leiste im Half Crimp greifen und mit den Beinen anheben, bis das Gewicht knapp vom Boden ist', 'Arm gestreckt, Schulter aktiv, Handgelenk neutral', 'Halten, kontrolliert absetzen – nicht nachgreifen'] }),
  C('Pinch Block Lift', { timed: true, eq: ['Lift-Block'], weighted: true, loadProg: true, unilateral: true, muscles: ['Unterarme'], cues: ['Pinch-Block zwischen Daumen und Fingern einklemmen', 'Mit geradem Rücken aus den Beinen anheben', 'Daumen aktiv gegen die Finger drücken, Handgelenk stabil', 'Mit großem, bequemem Block beginnen und Gewicht langsam steigern'] }),
  C('Finger Curls (Langhantel)', { eq: ['Langhantel'], weighted: true, muscles: ['Unterarme'], cues: ['Langhantel im Untergriff, Unterarme auf den Oberschenkeln oder einer Bank', 'Stange bis in die Fingerspitzen abrollen lassen', 'Finger wieder vollständig schließen und das Handgelenk leicht einrollen', 'Langsam und kontrolliert, voller Bewegungsumfang'] }),
  C('Finger Curls am Block', { eq: ['Lift-Block'], weighted: true, loadProg: true, unilateral: true, muscles: ['Unterarme'], cues: ['Leiste mit leicht geöffneten Fingern fassen', 'Finger aktiv in die Leiste krümmen (Half Crimp) und das Gewicht so anheben', '2–3 s pro Wiederholung, kurz pausieren', 'Trainiert aktive Fingerkraft'] }),
  C('Reverse Wrist Curls', { eq: ['Kurzhanteln'], weighted: true, muscles: ['Unterarme'], cues: ['Unterarme auf Bank oder Oberschenkel, Handflächen nach unten', 'Handgelenk nach oben strecken, langsam absenken', 'Antagonisten-Training für gesunde Ellenbogen'] }),
  C('Pronation & Supination', { eq: ['Kurzhanteln'], weighted: true, muscles: ['Unterarme'], cues: ['Kurzhantel einseitig gefasst (wie einen Hammer), Ellenbogen 90° am Körper', 'Unterarm langsam nach innen und außen drehen', 'Kleines Gewicht, kontrolliert'] }),
  C('Fingerstrecker mit Gummiband', { eq: ['Band'], muscles: ['Unterarme'], cues: ['Gummiband um alle Fingerspitzen legen', 'Finger gegen den Widerstand weit öffnen', 'Langsam schließen – Antagonist zu den Fingerbeugern'] }),
  C('Campus mit Füßen', { eq: ['Campusboard'], muscles: ['Unterarme', 'Latissimus', 'Schultern'], cues: ['Füße auf Tritten, große Leisten', 'Hand über Hand nach oben greifen, Bewegung schnell und präzise', 'Einstieg in das Campustraining'] }),
  C('Campus Ladders 1-2-3', { eq: ['Campusboard'], muscles: ['Unterarme', 'Latissimus', 'Schultern'], cues: ['Ohne Füße, große Leisten', 'Hand über Hand jede Leiste greifen, ohne zu matchen', 'Schnell, sauber, Schultern aktiv – vor dem Bouldern, ausgeruht'] }),
  C('Campus Max Ladders', { eq: ['Campusboard'], muscles: ['Unterarme', 'Latissimus', 'Schultern'], cues: ['Weite Züge, z. B. 1-3-5', 'Explosiv ziehen, präzise treffen', 'Nur für erfahrene, verletzungsfreie Kletterer – lange Pausen'] }),
  C('Campus Bumps', { eq: ['Campusboard'], unilateral: true, muscles: ['Unterarme', 'Latissimus', 'Schultern'], cues: ['Beide Hände auf derselben Leiste', 'Eine Hand springt mehrfach Leiste für Leiste höher, die andere blockiert', 'Seiten wechseln'] }),
  C('Campus Doubles', { eq: ['Campusboard'], muscles: ['Unterarme', 'Latissimus', 'Schultern'], cues: ['Beide Hände gleichzeitig eine Leiste höher (oder tiefer) springen', 'Sehr belastend – nur gut aufgewärmt und erfahren'] }),
  C('Blockieren 90°', { timed: true, eq: ['Stange'], muscles: ['Latissimus', 'Bizeps', 'Unterarme'], cues: ['Hochziehen und mit 90° im Ellenbogen halten', 'Schultern tief, Rumpf fest', 'Kontrolliert ablassen'] }),
  C('Einarmiges Blockieren', { timed: true, eq: ['Stange'], unilateral: true, muscles: ['Latissimus', 'Bizeps', 'Unterarme'], cues: ['Mit beiden Armen hochziehen, dann eine Hand lösen', 'Position oben halten, Rumpf nicht verdrehen', 'Mit Schlinge zur Unterstützung beginnen'] }),
  C('Frenchies', { eq: ['Stange'], muscles: ['Latissimus', 'Bizeps', 'Unterarme'], cues: ['Hochziehen und oben 3–5 s halten, ablassen', 'Erneut hochziehen, bei 90° halten, ablassen', 'Erneut hochziehen, bei 120° halten – das ist 1 Wiederholung'] }),
  C('Offset-Klimmzüge', { eq: ['Stange'], unilateral: true, muscles: ['Latissimus', 'Bizeps'], cues: ['Eine Hand an der Stange, die andere tiefer an einer Schlinge oder Leiste', 'Hauptarbeit mit dem oberen Arm', 'Seiten wechseln'] }),
  C('Einarmige Negativ-Klimmzüge', { eq: ['Stange'], unilateral: true, muscles: ['Latissimus', 'Bizeps'], cues: ['Mit beiden Armen hoch, eine Hand lösen', 'So langsam wie möglich ablassen (3–5 s)', 'Schulter aktiv halten'] }),
  C('Scheibenwischer', { eq: ['Stange'], unilateral: true, muscles: ['Seitliche Bauchmuskeln', 'Bauch', 'Latissimus'], cues: ['An der Stange hängen, Beine hoch bis zu den Händen', 'Beine kontrolliert von Seite zu Seite drehen', 'Körperspannung für steile Wände'] }),
  C('Limit-Bouldern', { eq: ['Boulderwand'], muscles: ['Unterarme', 'Latissimus', 'Bauch'], cues: ['Boulder an deiner Leistungsgrenze wählen', 'Wenige, hochwertige Versuche mit 3–5 min Pause', 'Ausgeruht und gut aufgewärmt'] }),
  C('4x4 Boulder', { eq: ['Boulderwand'], muscles: ['Unterarme', 'Latissimus', 'Bauch'], cues: ['4 Boulder deutlich unter deinem Maximum direkt hintereinander', '4 Runden mit ca. 4 min Pause', 'Trainiert Kraftausdauer – sauber bleiben trotz Pump'] }),
  C('Board-Klettern (Moon/Kilter)', { eq: ['Boulderwand'], muscles: ['Unterarme', 'Latissimus', 'Bauch'], cues: ['Benchmark-Probleme am Trainingsboard', 'Pro Problem wenige Versuche, lange Pausen', 'Fokus auf Körperspannung und präzise Züge'] }),
  C('ARC-Training', { timed: true, eq: ['Boulderwand'], muscles: ['Unterarme'], cues: ['Leichtes Gelände durchgehend klettern', 'Leichter Pump erlaubt, nie ausgepumpt', 'Ruhig atmen, Technik sauber halten'] }),
];
CLIMB.forEach(e => { e.id = e.name; EX[e.name] = e; });
CHAINS.push(
  ['Hängen am Henkel (Jug Hang)', 'Max Hangs – Open Hand', 'Max Hangs – Half Crimp', 'Max Hangs – Full Crimp', 'Max Hangs Einarmig'],
  ['Density Hangs – Open Hand', 'Density Hangs – Half Crimp'],
  ['Repeaters 7/3 – Open Hand', 'Repeaters 7/3 – Half Crimp'],
  ['Campus mit Füßen', 'Campus Ladders 1-2-3', 'Campus Max Ladders', 'Campus Doubles'],
  ['Blockieren 90°', 'Frenchies', 'Einarmiges Blockieren'],
  ['Offset-Klimmzüge', 'Einarmige Negativ-Klimmzüge'],
);
const X = (e, s, mx, mn, kg, o) => [e, s, mx, mn, kg, o];
WORKOUTS.push(
  W('kl-basis', 'Hangboard Basics', 'Einstieg ins Fingertraining', 'climb', 'Einsteiger', 20, 'hangboard', [
    X('Hängen am Henkel (Jug Hang)', 3, 20, 15), X('Max Hangs – Open Hand', 3, 10, 7, 0, { note: 'große Leiste 25–30 mm · Füße zur Entlastung ok', rest: 120 }), X('Hangboard-Klimmzüge', 3, 5, 3), X('Fingerstrecker mit Gummiband', 2, 25, 20)]),
  W('kl-maxhangs', 'Max Hangs', 'Maximale Fingerkraft', 'climb', 'Profi', 30, 'hangboard', [
    X('Max Hangs – Half Crimp', 5, 10, 10, 0, { note: '20 mm · Half Crimp · 2–3 s Reserve', rest: 180 }), X('Max Hangs – Open Hand', 3, 10, 10, 0, { note: '20 mm · Open Hand', rest: 180 }), X('Hangboard-Klimmzüge', 3, 6, 4)]),
  W('kl-repeaters', 'Repeaters 7/3', 'Kraftausdauer der Finger', 'climb', 'Fortgeschritten', 35, 'hangboard', [
    X('Repeaters 7/3 – Half Crimp', 4, 6, 6, 0, { note: '20 mm · 7 s an / 3 s Pause', rest: 180 }), X('Repeaters 7/3 – Open Hand', 3, 6, 6, 0, { note: '20 mm · 7 s an / 3 s Pause', rest: 180 })]),
  W('kl-inthangs', 'Intermittent Hangs', 'Kraft + Ausdauer kombiniert', 'climb', 'Profi', 30, 'hangboard', [
    X('Intermittent Hangs 10/20', 4, 4, 4, 0, { note: '10 s an / 20 s Pause', rest: 120 })]),
  W('kl-753', '7/53 Hangs', 'Schwere Hänge mit langen Pausen', 'climb', 'Profi', 30, 'hangboard', [
    X('7/53 Hangs', 4, 3, 3, 0, { note: '~20 mm · 7 s an / 53 s Pause', rest: 240 })]),
  W('kl-density', 'Density Hangs', 'Sehnen & Bindegewebe stärken', 'climb', 'Fortgeschritten', 20, 'hangboard', [
    X('Density Hangs – Half Crimp', 3, 30, 20, 0, { note: '18–25 mm · moderate Last', rest: 150 }), X('Density Hangs – Open Hand', 3, 30, 20, 0, { note: '18–25 mm · moderate Last', rest: 150 })]),
  W('kl-abrahangs', 'Abrahangs', '10 Minuten sehr locker – fast täglich möglich', 'climb', 'Einsteiger', 12, 'hangboard', [
    X('Abrahangs', 1, 20, 20, 0, { note: '20 mm · Füße bleiben am Boden · Griff alle ~3 Wdh. wechseln' })], { noWarmup: true }),
  W('kl-nohangs', 'No-Hangs & Block Lifts', 'Fingerkraft im Stehen, ohne Hängen', 'climb', 'Fortgeschritten', 30, 'lift', [
    X('Crimp Block Lift', 4, 10, 7, 20, { note: '20 mm · Half Crimp', rest: 120 }), X('Pinch Block Lift', 4, 10, 7, 15, { rest: 120 }), X('Finger Curls (Langhantel)', 3, 10, 8, 30), X('Reverse Wrist Curls', 2, 15, 12, 5)]),
  W('kl-campus', 'Campus Power', 'Kontaktkraft & Explosivität', 'climb', 'Elite', 30, 'campus', [
    X('Campus mit Füßen', 2, 6, 6), X('Campus Ladders 1-2-3', 3, 6, 6, 0, { note: 'große Leisten · 6 Züge' }), X('Campus Max Ladders', 4, 3, 3, 0, { note: '1-3-5' }), X('Campus Bumps', 3, 3, 3)]),
  W('kl-zug', 'Kletter-Zugkraft', 'Blockieren, Einarmig, Körperspannung', 'climb', 'Profi', 40, 'pull', [
    X('Blockieren 90°', 3, 10, 8), X('Frenchies', 3, 4, 3), X('Offset-Klimmzüge', 3, 5, 4), X('Einarmige Negativ-Klimmzüge', 3, 3, 2), X('Scheibenwischer', 3, 8, 6), X('Front Lever Gewinkelt', 3, 8, 6)]),
  W('kl-boulder', 'Boulder-Power', 'Limit-Bouldern + 4×4', 'climb', 'Fortgeschritten', 75, 'wall', [
    X('Limit-Bouldern', 5, 4, 3, 0, { note: 'Versuche pro Boulder', rest: 240 }), X('4x4 Boulder', 4, 4, 4, 0, { note: '4 Boulder ohne Pause = 1 Runde', rest: 240 })]),
  W('kl-board', 'Trainingsboard', 'Moon-/Kilterboard Session', 'climb', 'Profi', 60, 'wall', [
    X('Board-Klettern (Moon/Kilter)', 6, 3, 2, 0, { note: 'Versuche pro Problem', rest: 180 })]),
  W('kl-antagonist', 'Antagonisten & Prävention', 'Schultern & Unterarme gesund halten', 'climb', 'Einsteiger', 20, 'push', [
    X('Liegestütze', 3, 15, 10), X('Reverse Wrist Curls', 3, 15, 12, 5), X('Pronation & Supination', 2, 12, 12, 3), X('Fingerstrecker mit Gummiband', 2, 25, 20), X('Außenrotation mit Band', 2, 15, 12), X('Y Raises', 2, 12, 10)]),
  W('kl-arc', 'ARC & Ausdauer', 'Lange, lockere Kletterzeit', 'climb', 'Einsteiger', 45, 'wall', [
    X('ARC-Training', 2, 1200, 900, 0, { note: 'locker · leichter Pump erlaubt', rest: 300 })]),
);
EQUIPMENT.push('Hangboard', 'Lift-Block', 'Campusboard', 'Boulderwand');

const LEVELS = ['Einsteiger', 'Fortgeschritten', 'Profi', 'Elite'];
/* Ergänzte Übungen, Ketten und ausführliche Beschreibungen (desc.js) */
(window.RF_EXTRA || []).forEach(e => { if (!EX[e.name]) EX[e.name] = { id: e.name, cues: [], ...e }; });
(window.RF_EXTRA_CHAINS || []).forEach(c => { if (c.every(n => EX[n])) CHAINS.push(c); });
/* Korrekturen der Einordnung Halten ↔ Wiederholungen */
['Schiffchen lvl 1', 'Schiffchen lvl 2', 'Schiffchen lvl 3', 'Unterarmstütz', 'Stütz RTO', 'Vierfüßlerstand lvl 1', 'Liegender Handstand', 'Unterstützter Handstand', 'Human Flag Gespreizt'].forEach(n => { if (EX[n]) EX[n].timed = true; });
['Worlds Greatest Stretch', 'Beinschwünge Frontal', 'Beinschwünge Seitlich'].forEach(n => { if (EX[n]) EX[n].timed = false; });
(() => { const D = window.RF_DESC || {}; Object.values(EX).forEach(e => { const d = D[e.name]; if (d) { e.setup = d.a; e.steps = d.b; e.tips = d.t || []; e.cues = d.b; } }); })();
const slug = n => n.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
Object.values(EX).forEach(e => e.slug = slug(e.name));

window.RF_DATA = { EX, CHAINS, WORKOUTS, WARMUP, EQUIPMENT, LEVELS, slug };
})();
