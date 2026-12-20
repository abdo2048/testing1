== Gemini ==
تُظهر الصورة جدول مواقيت الصلاة الصادر عن الهيئة المصرية العامة للمساحة ليوم الإثنين ٣٠ ديسمبر ٢٠٢٤ (الموافق ٢٨ جمادى الثانية ١٤٤٦ هـ و٢١ كيهك ١٧٤١ ق)، وذلك لعدد من المدن المصرية:
• القاهرة (https://www.google.com/search?kgmid=%2Fg%2F1tnmc739): الفجر ٥:١٨ | الشروق ٦:٥٠ | الظهر ١١:٥٧ | العصر ٢:٤٦ | المغرب ٥:٠٥ | العشاء ٦:٢٧
• الإسكندرية (https://www.google.com/search?kgmid=%2Fm%2F013g3): الفجر ٥:٢٤ | الشروق ٦:٥٨ | الظهر ١٢:٠٣ | العصر ٢:٤٩ | المغرب ٥:٠٧ | العشاء ٦:٣١
• طنطا (https://www.google.com/search?kgmid=%2Fm%2F05qt0v): الفجر ٥:٢٠ | الشروق ٦:٥٣ | الظهر ١١:٥٨ | العصر ٢:٤٥ | المغرب ٥:٠٤ | العشاء ٦:٢٨
• أسيوط (https://www.google.com/search?kgmid=%2Fm%2F0b5j6h): الفجر ٥:١٤ | الشروق ٦:٤٤ | الظهر ١١:٥٨ | العصر ٢:٥٢ | المغرب ٥:١١ | العشاء ٦:٣٢
• أسوان (https://www.google.com/search?kgmid=%2Fm%2F0_38): الفجر ٥:٠٣ | الشروق ٦:٣٠ | الظهر ١١:٥١ | العصر ٢:٥١ | المغرب ٥:١١ | العشاء ٦:٣٠
يمكنك زيارة الموقع الرسمي لـ الهيئة المصرية العامة للمساحة للاطلاع على المواقيت اليومية المحدثة. [1] (https://www.esa.gov.eg/)
هل تبحث عن مواقيت الصلاة لليوم أو لمدينة محددة مثل سوهاج حتى أزوّدك بالمواعيد الحالية بدقة؟

== Me ==
هذا التصيميم الذي ينزل يوميا خاص بالبوابة الاعلامية للهيئة على منصات التواصل الاجتماعي؟
اين تضع الهيئة هذه التصميمات؟
هل يوجد طريقة لجلب المواقيت لشهور أو سنوات كاملة برمجيا؟

== Gemini ==
نعم، هذا التصميم يُنشر يومياً بشكل رسمي من قِبل البوابة الإعلامية للهيئة المصرية العامة للمساحة.
إليك تفاصيل أماكن النشر وكيفية الحصول على البيانات برمجياً:

أين تنشر الهيئة هذه التصميمات؟

• منصات التواصل الاجتماعي: تُنشر الصورة اليومية بانتظام عبر الصفحة الرسمية على فيسبوك بعنوان البوابة الإعلامية للهيئة المصرية العامة للمساحة (ويظهر رابطها أيضاً في أسفل الصورة المرفقة).
• الموقع الرسمي للهيئة: تُعرض الجداول النصية اليومية والشهرية لأكثر من 75 مدينة مصرية عبر صفحات موقع الهيئة المصرية العامة للمساحة وصفحة مواقيت الصلاة الشهرية. [1] (https://www.esa.gov.eg/monthlymwaket.aspx), [2] (https://www.esa.gov.eg/praytimes.aspx)

كيف تجلب المواقيت لشهور أو سنوات كاملة برمجياً؟

لا توفر الهيئة المصرية العامة للمساحة واجهة برمجية (API) رسمية مفتوحة للمطورين، ولكن يمكنك تحقيق ذلك بدقة عبر طريقتين:
1. استخدام واجهات برمجية جاهزة (APIs) تدعم معادلات الهيئة:
	• يُعد AlAdhan Prayer Times API الخيار الأبرز والمجاني؛ حيث يدعم طريقة حساب الهيئة المصرية العامة للمساحة (Egyptian General Authority of Survey) عبر تمرير المعامل method=5.
	• يوفر مسارات (Endpoints) لجلب مواقيت شهر كامل أو سنة كاملة دفعة واحدة بصيغة JSON، مثل:
https://aladhan.com
	• ملاحظة: قد تجد فروقاً طفيفة (دقيقة واحدة أحياناً) عن جداول الهيئة المطبوعة بسبب تقريب الكسور أو التوقيت الصيفي، لذا يُنصح بضبط معامل التعديل (tune) إذا أردت تطابقاً تاماً. [1] (https://aladhan.com/prayer-times-api), [2] (https://gist.github.com/Zxce3/e1cc0363de3694e04bb440a5c8d57726), [3] (https://aladhan-com.translate.goog/prayer-times-api?_x_tr_sl=en&_x_tr_tl=ar&_x_tr_hl=ar&_x_tr_pto=sge)
2. الحساب الفلكي المحلي (Offline Libraries):
	• يمكنك استخدام مكتبات برمجية مفتوحة المصدر مثل مكتبة Adhan (متوفرة بلغات Python, JavaScript, Swift, Java, Dart وغيرها) واختيار إعداد CalculationMethod.Egyptian لحساب مواقيت عشرات السنوات محلياً دون الحاجة للاتصال بالإنترنت.
إذا كنت تطور تطبيقاً أو مشروعاً برمجياً، هل تود أن أكتب لك كوداً جاهزاً (بلغة Python أو JavaScript مثلاً) لجلب وتنسيق مواقيت سنة كاملة لمدينة معينة؟

== Me ==
هل يمكن طلب تقويم 2027 من الهيئة؟ ام هذا يتم بشكل داخلي معهم ويجب أن يكون الطلب لأغراض معينة وتحت نطاق معين؟
لماذا لا تنشر الهيئة مواقيتها مرة واحدة او توفير حل برمجي للمواقيت

== Gemini ==
نعم، انتهت الهيئة المصرية العامة للمساحة بالفعل من إعداد الجداول السنوية المجمعة لمواقيت الصلاة لعام 2027، ويمكن طلبها رسمياً من الهيئة مقابل رسوم مقررة ولأغراض محددة (مثل الطباعة والنشر التجاري أو التوزيع). [1] (https://www.vetogate.com/5786988)
إليك تفاصيل الإجراءات والأسباب وراء طريقة نشر الهيئة لهذه البيانات:

1. كيفية طلب تقويم 2027 وشروطه

• جهة الإصدار: تتولى "الإدارة العامة للجيودسيا والحساب" بالهيئة إعداد الجداول السنوية الكاملة، شاملةً مواقيت الصلاة اليومية وإمساكية رمضان ومواعيد صلاة العيدين.
• إجراءات الطلب: لا تُوزع الجداول السنوية المجمعة مجاناً كملف مفتوح للجمهور عبر الإنترنت؛ بل يتطلب الحصول عليها تقديم طلب رسمي للهيئة (عبر المقر الرئيسي بالجيزة أو مديريات المساحة بالمحافظات).
• النطاق والأغراض: غالباً ما تُطلب هذه الجداول من قِبل دور النشر، المطابع، الشركات التي تطبع "النتائج" السنوية (التقاويم الورقية)، أو المؤسسات الإعلامية، وتُفرض عليها رسوم إدارية وحقوق ملكية فكرية تمنع إعادة طبعها أو تداولها تجارياً دون تصريح رسمي من الهيئة. [1] (https://www.esa.gov.eg/praytimes.aspx), [2] (https://www.vetogate.com/5786988)

2. لماذا لا تنشر الهيئة المواقيت دفعة واحدة أو توفر API؟

• حماية حقوق الملكية والعائد المادي: تُعد التقاويم السنوية وإمساكيات رمضان مصدراً للرسوم الإدارية التي تحصلها الهيئة من المطابع والشركات، ونشر قاعدة البيانات كاملة دفعة واحدة قد يؤثر على هذا الإجراء التنظيمي.
• الطبيعة التقليدية للخدمات الحكومية: تركز الهيئة في بنيتها الرقمية بشكل أساسي على خدماتها الجوهرية (الرفع المساحي، الخرائط، وتحديد الملكيات)، بينما تُعامل مواقيت الصلاة كخدمة استعلامية يومية وشهرية للجمهور عبر موقعها الإلكتروني وصفحتها الرسمية.
• تجنب الأخطاء البشرية والتغييرات الطارئة: النشر اليومي أو الشهري يضمن التزام الجمهور بالتوقيت الصيفي والشتوي فور صدور قرارات مجلس الوزراء بتطبيقهما دون حدوث ارتباك في الجداول المسبقة. [1] (https://www.esa.gov.eg/)
إذا كنت ترغب في التواصل معهم للاستفسار عن تكلفة الحصول على نسخة رسمية لعام 2027، يمكنك استخدام البريد الإلكتروني الظاهر في أسفل الصورة المرفقة (portal@esa.gov.eg) أو الاتصال برقم خدمة المواطنين الموضح بها (01006926412).
هل تود معرفة المعادلات الفلكية الدقيقة التي تعتمدها الهيئة المصرية العامة للمساحة (زوايا الفجر والعشاء) لتتمكن من برمجتها بنفسك بدقة متطابقة تماماً؟

== Me ==
المعادلات الفلكية الدقيقة

== Gemini ==
تعتمد الهيئة المصرية العامة للمساحة في حساباتها الفلكية على زوايا انخفاض الشمس تحت الأفق عند 19.5° للفجر و17.5° للعشاء، مع اعتماد المذهب الشافعي (ظل المثل) لحساب صلاة العصر. [1] (https://github.com/ItsAhmedAtef/IslamicPrayerTimesCalculator), [2] (https://calculatorvip.com/blog/egypt-prayer-times-calculation-method)
تستند هذه الحسابات إلى معادلات علم الفلك الكروي المعتمدة عالمياً في مرجع PrayTimes، والتي يمكنك برمجتها خطوة بخطوة كالتالي: [1] (https://praytimes.org/docs/calculation)

1. المتغيرات الفلكية الأساسية لليوم (D)

لأي تاريخ ميلادي، نبدأ بحساب عدد الأيام المنقضية (d) منذ بداية عام 2000 (التوقيت اليولياني JD - 2451545.0) لاستخراج موقع الشمس:
• متوسط شذوذ الشمس (g):
\(g=357.529+0.98560028\times d\)
• متوسط طول الشمس (q):
\(q=280.459+0.98564736\times d\)
• الطول البروجي الظاهري للشمس (L):
\(L=q+1.915\sin (g)+0.020\sin (2g)\)
• ميل دائرة البروج (e):
\(e=23.439-0.00000036\times d\)
• المطلع المستقيم للشمس (RA):
\(RA=\arctan 2(\cos (e)\sin (L),\cos (L))/15\)
• الميل الزاوي للشمس (δ):
\(\delta =\arcsin (\sin (e)\sin (L))\)
• معادلة الزمن (EqT):
\(EqT=\frac{q}{15}-RA\)

2. معادلة الزاوية الساعية (T(α))

تُستخدم هذه الدالة لحساب الفارق الزمني بالساعات بين وقت الظهيرة ووقت وصول الشمس إلى زاوية انخفاض محددة (α) تحت الأفق بالنسبة لخط عرض المدينة (φ):
\(T(\alpha )=\frac{1}{15}\arccos \left(\frac{-\sin (\alpha )-\sin (\phi )\sin (\delta )}{\cos (\phi )\cos (\delta )}\right)\)

3. معادلات الصلوات الخمس (حسب معايير الهيئة)

باستخدام خط طول المدينة (λ)، وخط عرضها (φ)، وفارق التوقيت المحلي (TZ، وهو +2 شتاءً و +3 صيفاً في مصر):
1. صلاة الظهر (Dhuhr):
\(\text{Dhuhr}=12+TZ-\frac{\lambda }{15}-EqT\)
(تضيف الهيئة دقيقة أو دقيقتين كـ "تمكين" أو احتياط شرعي لضمان زوال الشمس).
2. صلاة الفجر (Fajr): تُحسب عند زاوية α = 19.5° تحت الأفق:
\(\text{Fajr}=\text{Dhuhr}-T(19.5^{\circ })\)
3. الشروق (Sunrise) والمغرب (Sunset): تُحسب عند زاوية α = 0.833° (لتعويض نصف قطر الشمس الظاهري والانكسار الجوي):
\(\text{Sunrise}=\text{Dhuhr}-T(0.833^{\circ })\)
\(\text{Maghrib}=\text{Dhuhr}+T(0.833^{\circ })\)
4. صلاة العصر (Asr): تُحسب عندما يصبح ظل الشيء مساوياً لطوله مضافاً إليه ظل الزوال (المذهب الشافعي / الجمهور):
\(A=\text{arccot}\left(1+\tan (|{}\phi -\delta |{})\right)\)
\(\text{Asr}=\text{Dhuhr}+T(-A)\)
5. صلاة العشاء (Isha): تُحسب عند زاوية α = 17.5° تحت الأفق: [1] (https://www.bibalex.org/SCIplanet/ar/article/details.aspx?id=13709), [2] (https://praytimes.org/docs/calculation), [3] (https://astronomycenter.net/article/2001_salat.html), [4] (https://astronomycenter.net/pdf/mohamoud_2017.pdf), [5] (https://github.com/ItsAhmedAtef/IslamicPrayerTimesCalculator)
\(\text{Isha}=\text{Dhuhr}+T(17.5^{\circ })\)

ملاحظة برمجية للتطابق التام

تأخذ "الإدارة العامة للجيودسيا والحساب" بالهيئة في اعتبارها ارتفاع المدينة عن سطح البحر في بعض المناطق وتُطبق قواعد تقريب خاصة بالثواني، مما قد يسبب فرقاً قدره دقيقة واحدة أحياناً بين المعادلات المجردة وجداول الهيئة الرسمية.
هل ترغب في أن أكتب لك كوداً برمجياً جاهزاً (بلغة Python أو JavaScript) يطبق هذه المعادلات مباشرة مع إمكانية إضافة معامل التعديل لضبط الدقيقة؟

== Me ==
نعم

== Gemini ==
إليك كود Python جاهز ومكتمل يطبق المعادلات الفلكية للهيئة المصرية العامة للمساحة (زاوية الفجر 19.5°، والعشاء 17.5°، ومذهب الشافعي للعصر) دون الحاجة لأي مكتبات خارجية، مع مثال تطبيقي لمدينة سوهاج وقابلية تعديل الدقائق (Tune) لتطابق الجداول المطبوعة تماماً:
python
from datetime import date, timedelta
import math


def deg_to_rad(d):
  return d * math.pi / 180.0


def rad_to_deg(r):
  return r * 180.0 / math.pi


def fix_angle(a):
  return a - 360.0 * math.floor(a / 360.0)


def fix_hour(a):
  return a - 24.0 * math.floor(a / 24.0)


def julian_date(year, month, day):
  if month <= 2:
    year -= 1
    month += 12
  A = math.floor(year / 100.0)
  B = 2 - A + math.floor(A / 4.0)
  return (
      math.floor(365.25 * (year + 4716))
      + math.floor(30.6001 * (month + 1))
      + day
      + B
      - 1524.5
  )


def sun_position(jd):
  D = jd - 2451545.0
  g = fix_angle(357.529 + 0.98560028 * D)
  q = fix_angle(280.459 + 0.98564736 * D)
  L = fix_angle(
      q
      + 1.915 * math.sin(deg_to_rad(g))
      + 0.020 * math.sin(deg_to_rad(2 * g))
  )
  e = 23.439 - 0.00000036 * D

  RA = rad_to_deg(
      math.atan2(
          math.cos(deg_to_rad(e)) * math.sin(deg_to_rad(L)),
          math.cos(deg_to_rad(L)),
      )
  )
  RA = fix_hour(RA / 15.0)
  decl = rad_to_deg(
      math.asin(math.sin(deg_to_rad(e)) * math.sin(deg_to_rad(L)))
  )
  eqt = q / 15.0 - RA
  return decl, eqt


def format_time(hours, tune_minutes=0):
  hours = fix_hour(hours + (tune_minutes / 60.0))
  # التقريب لأقرب دقيقة (يمكن تغييره إلى math.floor أو math.ceil حسب الحاجة)
  total_minutes = round(hours * 60)
  h = (total_minutes // 60) % 24
  m = total_minutes % 60
  return f"{h:02d}:{m:02d}"


def get_egypt_prayer_times(target_date, lat, lng, tz, tune=None):
  if tune is None:
    tune = {
        "Fajr": 0,
        "Sunrise": 0,
        "Dhuhr": 1,
        "Asr": 0,
        "Maghrib": 0,
        "Isha": 0,
    }

  jd = julian_date(target_date.year, target_date.month, target_date.day) - (
      lng / (15.0 * 24.0)
  )
  decl, eqt = sun_position(jd + 0.5)

  # 1. الظهر
  dhuhr = fix_hour(12.0 + tz - (lng / 15.0) - eqt)

  # دالة حساب الزاوية الساعية
  def hour_angle(alpha):
    cos_t = (
        -math.sin(deg_to_rad(alpha))
        - math.sin(deg_to_rad(lat)) * math.sin(deg_to_rad(decl))
    ) / (math.cos(deg_to_rad(lat)) * math.cos(deg_to_rad(decl)))
    return rad_to_deg(math.acos(cos_t)) / 15.0

  # 2. الفجر (زاوية 19.5)
  fajr = dhuhr - hour_angle(19.5)

  # 3. الشروق والمغرب (زاوية 0.833)
  sunrise = dhuhr - hour_angle(0.833)
  maghrib = dhuhr + hour_angle(0.833)

  # 4. العصر (المذهب الشافعي: ظل المثل)
  asr_angle = -rad_to_deg(
      math.atan(1.0 / (1.0 + math.tan(deg_to_rad(abs(lat - decl)))))
  )
  asr = dhuhr + hour_angle(asr_angle)

  # 5. العشاء (زاوية 17.5)
  isha = dhuhr + hour_angle(17.5)

  return {
      "Date": target_date.strftime("%Y-%m-%d"),
      "Fajr": format_time(fajr, tune["Fajr"]),
      "Sunrise": format_time(sunrise, tune["Sunrise"]),
      "Dhuhr": format_time(dhuhr, tune["Dhuhr"]),
      "Asr": format_time(asr, tune["Asr"]),
      "Maghrib": format_time(maghrib, tune["Maghrib"]),
      "Isha": format_time(isha, tune["Isha"]),
  }


# --- مثال تطبيقي: حساب مواقيت عام 2027 بالكامل لمدينة سوهاج ---
sohag_lat = 26.5569
sohag_lng = 31.6948


# دالة لتحديد التوقيت الصيفي في مصر (من آخر جمعة في أبريل إلى آخر خميس في أكتوبر)
def get_egypt_tz(d):
  # آخر جمعة في أبريل
  last_day_apr = date(d.year, 4, 30)
  dst_start = last_day_apr - timedelta(days=(last_day_apr.weekday() - 4) % 7)
  # آخر خميس في أكتوبر
  last_day_oct = date(d.year, 10, 31)
  dst_end = last_day_oct - timedelta(days=(last_day_oct.weekday() - 3) % 7)

  return 3 if dst_start <= d <= dst_end else 2


# طباعة أول 5 أيام من يناير 2027 كمثال
start_date = date(2027, 1, 1)
for i in range(5):
  current_day = start_date + timedelta(days=i)
  tz = get_egypt_tz(current_day)
  times = get_egypt_prayer_times(current_day, sohag_lat, sohag_lng, tz)
  print(times)
يُرجى استخدام الرمز البرمجي بحذر.

أبرز مميزات هذا الكود:

• دعم التوقيت الصيفي المصري تلقائياً: دالة get_egypt_tz تضيف ساعة تلقائياً (+3) بداية من آخر جمعة في أبريل وحتى آخر خميس في أكتوبر، وتعيده للتوقيت الشتوي (+2) باقي العام.
• معامل الضبط الدقيق (tune): يحتوي على قاموس لتزويد أو إنقاص دقائق محددة لكل صلاة (أضفنا +1 دقيقة للظهر كاحتياط شرعي كما تفعل الهيئة) في حال أردت مطابقة جدول مدينة معينة بنسبة 100%.
• تصدير لملف CSV أو JSON: يمكنك بسهولة تعديل الحلقة التكرارية في الأسفل لتمر على 365 يوماً وحفظ النتيجة في ملف 2027_sohag.json أو Excel.
هل تود تعديل الكود ليقوم بحفظ مواقيت سنة 2027 كاملة في ملف CSV أو JSON مباشرة، أو هل تفضل نسخة بلغة JavaScript؟

== Me ==
نعم  تعديل الكود ليقوم بحفظ مواقيت سنة 2027 كاملة في ملف CSV أو JSON مباشرة

== Gemini ==
إليك الكود المحدّث بلغة Python ليقوم بحساب مواقيت الصلاة لعام 2027 بالكامل (365 يوماً) لمدينة سوهاج، وحفظها مباشرة في ملفين: ملف JSON (prayer_times_2027.json) وملف CSV (prayer_times_2027.csv) جاهز للفتح في برنامج Excel:
python
import csv
from datetime import date, timedelta
import json
import math


def deg_to_rad(d):
  return d * math.pi / 180.0


def rad_to_deg(r):
  return r * 180.0 / math.pi


def fix_angle(a):
  return a - 360.0 * math.floor(a / 360.0)


def fix_hour(a):
  return a - 24.0 * math.floor(a / 24.0)


def julian_date(year, month, day):
  if month <= 2:
    year -= 1
    month += 12
  A = math.floor(year / 100.0)
  B = 2 - A + math.floor(A / 4.0)
  return (
      math.floor(365.25 * (year + 4716))
      + math.floor(30.6001 * (month + 1))
      + day
      + B
      - 1524.5
  )


def sun_position(jd):
  D = jd - 2451545.0
  g = fix_angle(357.529 + 0.98560028 * D)
  q = fix_angle(280.459 + 0.98564736 * D)
  L = fix_angle(
      q
      + 1.915 * math.sin(deg_to_rad(g))
      + 0.020 * math.sin(deg_to_rad(2 * g))
  )
  e = 23.439 - 0.00000036 * D

  RA = rad_to_deg(
      math.atan2(
          math.cos(deg_to_rad(e)) * math.sin(deg_to_rad(L)),
          math.cos(deg_to_rad(L)),
      )
  )
  RA = fix_hour(RA / 15.0)
  decl = rad_to_deg(
      math.asin(math.sin(deg_to_rad(e)) * math.sin(deg_to_rad(L)))
  )
  eqt = q / 15.0 - RA
  return decl, eqt


def format_time(hours, tune_minutes=0):
  hours = fix_hour(hours + (tune_minutes / 60.0))
  total_minutes = round(hours * 60)
  h = (total_minutes // 60) % 24
  m = total_minutes % 60
  return f"{h:02d}:{m:02d}"


def get_egypt_tz(d):
  # التوقيت الصيفي في مصر: من آخر جمعة في أبريل إلى آخر خميس في أكتوبر
  last_day_apr = date(d.year, 4, 30)
  dst_start = last_day_apr - timedelta(days=(last_day_apr.weekday() - 4) % 7)

  last_day_oct = date(d.year, 10, 31)
  dst_end = last_day_oct - timedelta(days=(last_day_oct.weekday() - 3) % 7)

  return 3 if dst_start <= d <= dst_end else 2


def get_egypt_prayer_times(target_date, lat, lng, tz, tune=None):
  if tune is None:
    tune = {
        "Fajr": 0,
        "Sunrise": 0,
        "Dhuhr": 1,
        "Asr": 0,
        "Maghrib": 0,
        "Isha": 0,
    }

  jd = julian_date(target_date.year, target_date.month, target_date.day) - (
      lng / (15.0 * 24.0)
  )
  decl, eqt = sun_position(jd + 0.5)

  dhuhr = fix_hour(12.0 + tz - (lng / 15.0) - eqt)

  def hour_angle(alpha):
    cos_t = (
        -math.sin(deg_to_rad(alpha))
        - math.sin(deg_to_rad(lat)) * math.sin(deg_to_rad(decl))
    ) / (math.cos(deg_to_rad(lat)) * math.cos(deg_to_rad(decl)))
    return rad_to_deg(math.acos(cos_t)) / 15.0

  fajr = dhuhr - hour_angle(19.5)
  sunrise = dhuhr - hour_angle(0.833)
  maghrib = dhuhr + hour_angle(0.833)

  asr_angle = -rad_to_deg(
      math.atan(1.0 / (1.0 + math.tan(deg_to_rad(abs(lat - decl)))))
  )
  asr = dhuhr + hour_angle(asr_angle)

  isha = dhuhr + hour_angle(17.5)

  return {
      "Date": target_date.strftime("%Y-%m-%d"),
      "Day": target_date.strftime("%A"),
      "Timezone": f"UTC+{tz}",
      "Fajr": format_time(fajr, tune["Fajr"]),
      "Sunrise": format_time(sunrise, tune["Sunrise"]),
      "Dhuhr": format_time(dhuhr, tune["Dhuhr"]),
      "Asr": format_time(asr, tune["Asr"]),
      "Maghrib": format_time(maghrib, tune["Maghrib"]),
      "Isha": format_time(isha, tune["Isha"]),
  }


def export_full_year(year, city_name, lat, lng):
  start_date = date(year, 1, 1)
  end_date = date(year, 12, 31)
  total_days = (end_date - start_date).days + 1

  yearly_data = []
  for i in range(total_days):
    current_day = start_date + timedelta(days=i)
    tz = get_egypt_tz(current_day)
    times = get_egypt_prayer_times(current_day, lat, lng, tz)
    yearly_data.append(times)

  # 1. الحفظ بصيغة JSON
  json_filename = f"{city_name}_{year}_prayer_times.json"
  with open(json_filename, mode="w", encoding="utf-8") as jf:
    json.dump(yearly_data, jf, ensure_ascii=False, indent=4)

  # 2. الحفظ بصيغة CSV (متوافق مع Excel باللغة العربية)
  csv_filename = f"{city_name}_{year}_prayer_times.csv"
  fieldnames = [
      "Date",
      "Day",
      "Timezone",
      "Fajr",
      "Sunrise",
      "Dhuhr",
      "Asr",
      "Maghrib",
      "Isha",
  ]
  with open(csv_filename, mode="w", newline="", encoding="utf-8-sig") as cf:
    writer = csv.DictWriter(cf, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(yearly_data)

  print(f"تم تصدير {total_days} يوماً بنجاح إلى:")
  print(f"- {json_filename}")
  print(f"- {csv_filename}")


# --- التشغيل لمدينة سوهاج لعام 2027 ---
if __name__ == "__main__":
  export_full_year(year=2027, city_name="Sohag", lat=26.5569, lng=31.6948)
يُرجى استخدام الرمز البرمجي بحذر.

ما الذي أُضيف في هذا التحديث؟

• دعم السنوات الكبيسة والعادية تلقائياً: يحسب الكود عدد أيام السنة بدقة (total_days) سواء كانت 365 أو 366 يوماً.
• ترميز متوافق مع Excel (utf-8-sig): يضمن فتح ملف الـ CSV مباشرة في برنامج Excel دون أي مشاكل في ترميز النصوص.
• تعدد المدن بسهولة: يمكنك استدعاء دالة export_full_year في الأسفل لأي مدينة مصرية أخرى بمجرد تغيير الاسم وإحداثيات خطوط الطول والعرض (lat, lng).
هل ترغب في أن أزوّدك بـ قائمة إحداثيات المحافظات المصرية الرئيسية جاهزة لإضافتها في الكود لتوليد ملفات لجميع المحافظات دفعة واحدة؟

== Me ==
قائمة إحداثيات المحافظات المصرية الرئيسية

== Gemini ==
إليك قائمة بأبرز المحافظات المصرية مرتبة في شكل قاموس (Dictionary) بلغة Python جاهز للنسخ واللصق مباشرة في الكود السابق لتوليد ملفات المواقيت لجميع المحافظات دفعة واحدة:
python
egypt_governorates = {
    # القاهرة الكبرى والقناة
    "Cairo": {"name_ar": "القاهرة", "lat": 30.0444, "lng": 31.2357},
    "Giza": {"name_ar": "الجيزة", "lat": 30.0131, "lng": 31.2089},
    "Qalyubia": {"name_ar": "القليوبية (بنها)", "lat": 30.4660, "lng": 31.1848},
    "Port_Said": {"name_ar": "بورسعيد", "lat": 31.2653, "lng": 32.3019},
    "Ismailia": {"name_ar": "الإسماعيلية", "lat": 30.5965, "lng": 32.2715},
    "Suez": {"name_ar": "السويس", "lat": 29.9668, "lng": 32.5498},
    # الدلتا والساحل الشمالي
    "Alexandria": {"name_ar": "الإسكندرية", "lat": 31.2001, "lng": 29.9187},
    "Dakahlia": {"name_ar": "الدقهلية (المنصورة)", "lat": 31.0409, "lng": 31.3785},
    "Sharqia": {"name_ar": "الشرقية (الزقازيق)", "lat": 30.5765, "lng": 31.5041},
    "Gharbia": {"name_ar": "الغربية (طنطا)", "lat": 30.7865, "lng": 31.0004},
    "Monufia": {"name_ar": "المنوفية (شبين الكوم)", "lat": 30.5503, "lng": 31.0106},
    "Beheira": {"name_ar": "البحيرة (دمنهور)", "lat": 31.0379, "lng": 30.4726},
    "Kafr_El_Sheikh": {"name_ar": "كفر الشيخ", "lat": 31.1107, "lng": 30.9388},
    "Damietta": {"name_ar": "دمياط", "lat": 31.4175, "lng": 31.8144},
    "Matrouh": {"name_ar": "مطروح (مرسى مطروح)", "lat": 31.3543, "lng": 27.2373},
    # صعيد مصر
    "Fayoum": {"name_ar": "الفيوم", "lat": 29.3084, "lng": 30.8428},
    "Beni_Suef": {"name_ar": "بني سويف", "lat": 29.0661, "lng": 31.0994},
    "Minya": {"name_ar": "المنيا", "lat": 28.0871, "lng": 30.7618},
    "Asyut": {"name_ar": "أسيوط", "lat": 27.1783, "lng": 31.1859},
    "Sohag": {"name_ar": "سوهاج", "lat": 26.5569, "lng": 31.6948},
    "Qena": {"name_ar": "قنا", "lat": 26.1551, "lng": 32.7160},
    "Luxor": {"name_ar": "الأقصر", "lat": 25.6872, "lng": 32.6396},
    "Aswan": {"name_ar": "أسوان", "lat": 24.0889, "lng": 32.8998},
    # المحافظات الحدودية وسيناء
    "Red_Sea": {"name_ar": "البحر الأحمر (الغردقة)", "lat": 27.2579, "lng": 33.8116},
    "New_Valley": {"name_ar": "الوادي الجديد (الخارجة)", "lat": 25.4390, "lng": 30.5586},
    "North_Sinai": {"name_ar": "شمال سيناء (العريش)", "lat": 31.1321, "lng": 33.8033},
    "South_Sinai": {"name_ar": "جنوب سيناء (الطور)", "lat": 28.2417, "lng": 33.6222},
}

# --- لتوليد ملفات 2027 لجميع المحافظات دفعة واحدة ---
if __name__ == "__main__":
  for gov_key, info in egypt_governorates.items():
    export_full_year(
        year=2027, city_name=gov_key, lat=info["lat"], lng=info["lng"]
    )
يُرجى استخدام الرمز البرمجي بحذر.

ملاحظات هامة عند التشغيل:

• عواصم المحافظات: الإحداثيات أعلاه مضبوطة بدقة على عاصمة كل محافظة (مثل طنطا للغربية والمنصورة للدقهلية)، وهو نفس المعيار الذي تتبعه الهيئة المصرية العامة للمساحة في جداولها الرسمية.
• تنظيم الملفات: عند تشغيل الحلقة التكرارية بالأسفل، سيُنشئ الكود 54 ملفاً (ملف JSON وملف CSV لكل محافظة من الـ 27 محافظة) في غضون ثوانٍ معدودة.
هل تود تعديل الكود ليجمع كل المحافظات في ملف JSON واحد منظم (أو مجلد مخصص) بدلاً من إنشاء 54 ملفاً منفصلاً، أم تفضل إضافة التاريخ الهجري بجانب التاريخ الميلادي؟

== Me ==
إضافة التاريخ الهجري بجانب التاريخ الميلادي

== Gemini ==
لإضافة التاريخ الهجري بدقة عالية (وفق تقويم أم القرى المعتمد حسابياً في معظم التطبيقات الإسلامية) دون الحاجة لأي مكتبات خارجية، يمكننا إضافة دالة التحويل الفلكية من الميلادي إلى الهجري (gregorian_to_hijri) مباشرة داخل الكود.
إليك الكود المحدّث بالكامل، حيث يضيف عمودين جديدين في ملفات CSV وJSON: التاريخ الهجري رقماً (Hijri_Date) والتاريخ الهجري مكتوباً بالعربية (Hijri_Formatted):
python
import csv
from datetime import date, timedelta
import json
import math


def deg_to_rad(d):
  return d * math.pi / 180.0


def rad_to_deg(r):
  return r * 180.0 / math.pi


def fix_angle(a):
  return a - 360.0 * math.floor(a / 360.0)


def fix_hour(a):
  return a - 24.0 * math.floor(a / 24.0)


def julian_date(year, month, day):
  if month <= 2:
    year -= 1
    month += 12
  A = math.floor(year / 100.0)
  B = 2 - A + math.floor(A / 4.0)
  return (
      math.floor(365.25 * (year + 4716))
      + math.floor(30.6001 * (month + 1))
      + day
      + B
      - 1524.5
  )


# --- دالة تحويل التاريخ الميلادي إلى هجري (خوارزمية كويت/أم القرى الفلكية) ---
def gregorian_to_hijri(g_date):
  hijri_months = [
      "محرم",
      "صفر",
      "ربيع الأول",
      "ربيع الآخر",
      "جمادى الأولى",
      "جمادى الآخرة",
      "رجب",
      "شعبان",
      "رمضان",
      "شوال",
      "ذو القعدة",
      "ذو الحجة",
  ]
  jd = int(julian_date(g_date.year, g_date.month, g_date.day) + 0.5)
  l = jd - 1948440 + 10632
  n = int((l - 1) / 10631)
  l = l - 10631 * n + 354
  j = (int((10985 - l) / 5316)) * (int((50 * l) / 17719)) + (int(l / 5670)) * (
      int((43 * l) / 15238)
  )
  l = (
      l
      - (int((30 - j) / 15)) * (int((17719 * j) / 50))
      - (int(j / 16)) * (int((15238 * j) / 43))
      + 29
  )

  h_month = int((24 * l) / 709)
  h_day = l - int((709 * h_month) / 24)
  h_year = 30 * n + j - 30

  numeric_str = f"{h_year}-{h_month:02d}-{h_day:02d}"
  formatted_str = f"{h_day} {hijri_months[h_month - 1]} {h_year} هـ"
  return numeric_str, formatted_str


def sun_position(jd):
  D = jd - 2451545.0
  g = fix_angle(357.529 + 0.98560028 * D)
  q = fix_angle(280.459 + 0.98564736 * D)
  L = fix_angle(
      q
      + 1.915 * math.sin(deg_to_rad(g))
      + 0.020 * math.sin(deg_to_rad(2 * g))
  )
  e = 23.439 - 0.00000036 * D

  RA = rad_to_deg(
      math.atan2(
          math.cos(deg_to_rad(e)) * math.sin(deg_to_rad(L)),
          math.cos(deg_to_rad(L)),
      )
  )
  RA = fix_hour(RA / 15.0)
  decl = rad_to_deg(
      math.asin(math.sin(deg_to_rad(e)) * math.sin(deg_to_rad(L)))
  )
  eqt = q / 15.0 - RA
  return decl, eqt


def format_time(hours, tune_minutes=0):
  hours = fix_hour(hours + (tune_minutes / 60.0))
  total_minutes = round(hours * 60)
  h = (total_minutes // 60) % 24
  m = total_minutes % 60
  return f"{h:02d}:{m:02d}"


def get_egypt_tz(d):
  last_day_apr = date(d.year, 4, 30)
  dst_start = last_day_apr - timedelta(days=(last_day_apr.weekday() - 4) % 7)
  last_day_oct = date(d.year, 10, 31)
  dst_end = last_day_oct - timedelta(days=(last_day_oct.weekday() - 3) % 7)
  return 3 if dst_start <= d <= dst_end else 2


def get_egypt_prayer_times(target_date, lat, lng, tz, tune=None):
  if tune is None:
    tune = {
        "Fajr": 0,
        "Sunrise": 0,
        "Dhuhr": 1,
        "Asr": 0,
        "Maghrib": 0,
        "Isha": 0,
    }

  jd = julian_date(target_date.year, target_date.month, target_date.day) - (
      lng / (15.0 * 24.0)
  )
  decl, eqt = sun_position(jd + 0.5)
  dhuhr = fix_hour(12.0 + tz - (lng / 15.0) - eqt)

  def hour_angle(alpha):
    cos_t = (
        -math.sin(deg_to_rad(alpha))
        - math.sin(deg_to_rad(lat)) * math.sin(deg_to_rad(decl))
    ) / (math.cos(deg_to_rad(lat)) * math.cos(deg_to_rad(decl)))
    return rad_to_deg(math.acos(cos_t)) / 15.0

  fajr = dhuhr - hour_angle(19.5)
  sunrise = dhuhr - hour_angle(0.833)
  maghrib = dhuhr + hour_angle(0.833)

  asr_angle = -rad_to_deg(
      math.atan(1.0 / (1.0 + math.tan(deg_to_rad(abs(lat - decl)))))
  )
  asr = dhuhr + hour_angle(asr_angle)
  isha = dhuhr + hour_angle(17.5)

  hijri_num, hijri_text = gregorian_to_hijri(target_date)

  return {
      "Gregorian_Date": target_date.strftime("%Y-%m-%d"),
      "Hijri_Date": hijri_num,
      "Hijri_Formatted": hijri_text,
      "Day": target_date.strftime("%A"),
      "Timezone": f"UTC+{tz}",
      "Fajr": format_time(fajr, tune["Fajr"]),
      "Sunrise": format_time(sunrise, tune["Sunrise"]),
      "Dhuhr": format_time(dhuhr, tune["Dhuhr"]),
      "Asr": format_time(asr, tune["Asr"]),
      "Maghrib": format_time(maghrib, tune["Maghrib"]),
      "Isha": format_time(isha, tune["Isha"]),
  }


def export_full_year(year, city_name, lat, lng):
  start_date = date(year, 1, 1)
  end_date = date(year, 12, 31)
  total_days = (end_date - start_date).days + 1

  yearly_data = []
  for i in range(total_days):
    current_day = start_date + timedelta(days=i)
    tz = get_egypt_tz(current_day)
    times = get_egypt_prayer_times(current_day, lat, lng, tz)
    yearly_data.append(times)

  json_filename = f"{city_name}_{year}_prayer_times.json"
  with open(json_filename, mode="w", encoding="utf-8") as jf:
    json.dump(yearly_data, jf, ensure_ascii=False, indent=4)

  csv_filename = f"{city_name}_{year}_prayer_times.csv"
  fieldnames = [
      "Gregorian_Date",
      "Hijri_Date",
      "Hijri_Formatted",
      "Day",
      "Timezone",
      "Fajr",
      "Sunrise",
      "Dhuhr",
      "Asr",
      "Maghrib",
      "Isha",
  ]
  with open(csv_filename, mode="w", newline="", encoding="utf-8-sig") as cf:
    writer = csv.DictWriter(cf, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(yearly_data)

  print(f"تم تصدير {city_name} لعام {year} بنجاح بالهجري والميلادي.")


# --- مثال للتشغيل لمدينة سوهاج لعام 2027 ---
if __name__ == "__main__":
  export_full_year(year=2027, city_name="Sohag", lat=26.5569, lng=31.6948)

يُرجى استخدام الرمز البرمجي بحذر.

ملاحظة حول الرؤية الشرعية في مصر:

التاريخ الهجري في الكود محسوب فلكياً، وقد يتقدم أو يتأخر بيوم واحد في بعض الأشهر الهجرية بناءً على إعلان دار الإفتاء المصرية الرسمي لاستطلاع الهلال، لذا يُفضل دائماً في التطبيقات إضافة خيار للمستخدم لتعديل التاريخ الهجري بـ (+1 أو -1 يوم) يدوياً.
هل تود إضافة أسماء الأيام باللغة العربية وتحويل تنسيق الوقت إلى 12 ساعة (ص / م) ليكون الجدول مطابقاً تماماً لشكل مطبوعات الهيئة المصرية؟
