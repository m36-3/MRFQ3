# مَرفَق — موجز الهوية البصرية وبروبمتات الشعار

> الشعار الحالي (حرف «م» أبيض داخل مربع كحلي) **عنصر نائب** وُضع ليملأ الفراغ، لا هوية. هذا الملف يستبدله.

---

## 1. ما الذي نصمّم له

| | |
|---|---|
| **الاسم** | مَرفَق · MARFAQ |
| **المعنى** | «مَرفَق» = منشأة/خدمة عامة. وجذرها يحمل **الرِّفق** (اللطف)، و**المُرافَقة** (أن تكون مع أحدهم). ثلاثة معانٍ في كلمة واحدة: منشأة · لطف · رفقة |
| **ما هو** | منصة عراقية تجمع دليل المستشفيات + تنسيق الإسعاف + شبكة مصارف الدم |
| **من يستخدمه** | مواطن في لحظة قلق · مسعف في الميدان · إدارة مستشفى · مصرف دم · باحث |
| **أين يظهر** | أيقونة تبويب 16px · أيقونة تطبيق · شريط علوي · شاشة تحميل · تقارير PDF · ملصق توعوي · ملابس فريق |
| **المشاعر المستهدفة** | طمأنينة، سرعة، موثوقية، كفاءة، عراقية معاصرة |
| **المشاعر المرفوضة** | فزع، دم ظاهر، معاناة، طابع عسكري، رسمية جامدة |

---

## 2. محاذير إلزامية ⛔

| المحذور | السبب |
|---|---|
| **الهلال الأحمر أو الصليب الأحمر** | شعاران محميان قانونيًا باتفاقيات جنيف. استخدامهما مخالفة، لا مجرد تشابه |
| قطرة دم واقعية أو لون دم | يثير النفور في منتج يُستخدم وقت الخوف |
| عصا أسكليبيوس / الكادوسيوس | مبتذل ومستهلك في كل شعار صحي |
| سماعة طبيب أو صليب أخضر صيدلية | يقلّص المنصة إلى عيادة |
| سيارة إسعاف مرسومة حرفيًا | يقلّصها إلى خدمة واحدة من ثلاث |
| خط نبض ECG حرفي كامل | مستهلك جدًا — يُقبل فقط كتلميح مجرّد جدًا |
| تدرّجات معقدة أو ظلال أو 3D | تنهار عند 16px |
| خط عربي زخرفي مفرط | يصبح لطخة في الأحجام الصغيرة |

---

## 3. خمسة اتجاهات مفاهيمية

### الاتجاه 1 — «م» التي هي دبّوس خريطة ⭐ (الأقوى)
حرف **م** عربي هندسي، حلقته العليا هي ثقب دبّوس الخريطة، وذيله ينزل إلى طرف مدبّب.
**لماذا:** يقول «مكان» و«عربي» و«مَرفَق» في شكل واحد. يُقرأ عند 16px. فريد ولا يشبه أي شعار صحي.

### الاتجاه 2 — العُقَد الثلاث
ثلاث نقاط متصلة بخطوط رفيعة تشكّل مثلثًا غير متساوٍ: المستشفى · الإسعاف · مصرف الدم. يمكن للسالب بينها أن يوحي بحرف م.
**لماذا:** يجسّد جوهر المنتج — **الربط** — لا أيًّا من خدماته الثلاث.

### الاتجاه 3 — القوس الرافديني
قوس مدبّب مبسّط مستوحى من طاق كسرى والعمارة العراقية، يحتضن نقطة/شكلًا بداخله.
**لماذا:** «مَرفَق» كمأوى وملجأ، وعراقية بلا فلكلورية.

### الاتجاه 4 — المسار
خط واحد مستمر يتعرّج كشارع ثم يستقر في نقطة. التعرّج قد يلمّح للنبض دون أن يكونه.
**لماذا:** الحركة من الطلب إلى الوصول — روح المنصة.

### الاتجاه 5 — الرفقة
شكلان متداخلان، أكبر يحتضن أصغر، بينهما فراغ سالب يرسم م أو دبّوسًا.
**لماذا:** يترجم «الرِّفق» و«المرافَقة» بصريًا.

---

## 4. اللون والخط

### الألوان (من الموقع الحالي)
| اللون | الكود | الاستخدام |
|---|---|---|
| كحلي عميق | `#0B1B3B` | اللون الأساسي — ثقة وليل |
| أخضر طبي | `#2E7D6B` | اللون المميِّز — شفاء وحياة |
| أخضر فاتح | `#3D9985` | تدرّج ثانوي |
| أبيض | `#FFFFFF` | النسخة المعكوسة |
| أحمر | `#B42318` | **للتنبيهات في الواجهة فقط — ليس في الشعار** |

**القاعدة:** الشعار يجب أن ينجح بلونين فقط، وبلون واحد، وبالأسود على الأبيض.

### الخط
- **العربي:** Cairo (المستخدم حاليًا) أو IBM Plex Sans Arabic · الوزن 700–800
- **اللاتيني:** حروف كبيرة `MARFAQ` بتباعد واسع (`letter-spacing: 0.12em`)
- النسخة الرأسية: «مَرفَق» فوق و`MARFAQ` تحت بحجم أصغر

---

## 5. المتطلبات التقنية

- **SVG متجهي** مصدرًا، بمسارات محوّلة (لا نصوص حيّة)
- **قابل للقراءة عند 16×16 بكسل** — هذا هو الاختبار الحاسم
- **خمس نسخ:** كاملة أفقية · كاملة رأسية · أيقونة فقط · أحادية اللون · معكوسة للخلفيات الداكنة
- **مساحة تنفّس** لا تقل عن نصف ارتفاع الأيقونة من كل جهة
- **تصدير:** SVG · PNG (512، 192، 180، 32، 16) · PDF · ICO
- **اتجاه RTL:** في التخطيط الأفقي، الأيقونة **يمين** النص لا يساره

---

## 6. بروبمتات جاهزة لأدوات التوليد

### 6.1 الاتجاه 1 — «م» دبّوس الخريطة (الأساسي)

**عربي:**
```
شعار مسطّح بسيط لمنصة صحية عراقية اسمها «مَرفَق». الفكرة: حرف الميم
العربي مرسوم بشكل هندسي حديث، حلقته العليا دائرة مفرّغة تعمل كثقب
دبّوس الخريطة، وجسمه ينتهي بطرف مدبّب لأسفل كدبّوس موقع. خط واحد
بسُمك ثابت ونهايات دائرية. لونان فقط: كحلي عميق #0B1B3B وأخضر طبي
#2E7D6B. خلفية بيضاء مسطّحة تمامًا. بلا تدرّجات ولا ظلال ولا 3D.
بلا صليب أحمر أو هلال أحمر أو سماعة طبيب أو قطرة دم.
يجب أن يبقى واضحًا بحجم 16 بكسل. أسلوب أيقونات متجهية احترافية.
```

**English (Midjourney / Ideogram / DALL·E):**
```
Minimal flat vector logo for an Iraqi healthcare platform called MARFAQ.
Concept: the Arabic letter Meem (م) drawn in a modern geometric style, its
upper loop forming the hollow circle of a map pin, its body tapering to a
sharp downward point like a location marker. Single uniform stroke weight,
rounded terminals. Strictly two colors: deep navy #0B1B3B and medical teal
#2E7D6B. Pure white flat background. No gradients, no shadows, no 3D, no
bevel. Absolutely no red cross, no red crescent, no stethoscope, no blood
drop, no caduceus. Must remain legible at 16px favicon size. Professional
icon design, geometric precision, generous negative space, centered,
isolated on white. --style raw --v 6 --ar 1:1
```

### 6.2 الاتجاه 2 — العُقَد الثلاث

```
Minimal geometric vector logo mark: three circular nodes of slightly
different sizes connected by thin straight lines forming an asymmetric
triangle, suggesting a network of a hospital, an ambulance and a blood
bank. The negative space between the nodes subtly suggests the Arabic
letter Meem. Two colors only: deep navy #0B1B3B for the lines, medical
teal #2E7D6B for one accent node. Flat, no gradients. White background.
No medical clichés, no cross, no crescent. Legible at 16px.
Swiss design precision. --style raw --v 6 --ar 1:1
```

### 6.3 الاتجاه 3 — القوس الرافديني

```
Minimal flat vector logo: a simplified pointed Mesopotamian arch inspired
by ancient Iraqi architecture, rendered as a single clean outline, with a
small solid teal dot or location marker nestled at its center, suggesting
shelter and care. Deep navy #0B1B3B outline, medical teal #2E7D6B accent.
Pure geometry, uniform stroke, flat, no texture, no gradient. White
background. No religious symbolism, no red crescent, no medical cross.
Must work at favicon size. Modern Arabic brand identity.
--style raw --v 6 --ar 1:1
```

### 6.4 الاتجاه 4 — المسار

```
Minimal vector logo mark: one continuous line that bends twice like a city
street route and terminates in a solid filled circle, suggesting a journey
that reaches its destination. The bends subtly echo a heartbeat without
being a literal ECG line. Single uniform stroke, rounded caps. Deep navy
#0B1B3B line with the end dot in medical teal #2E7D6B. Flat, white
background, no gradients. No ambulance, no cross, no crescent.
Legible at 16px. --style raw --v 6 --ar 1:1
```

### 6.5 القفل الكامل (الأيقونة + الاسم)

```
Complete horizontal logo lock-up for a healthcare platform. Right side:
the Arabic wordmark «مَرفَق» in a bold geometric Arabic typeface (Cairo
Bold style), below it the Latin «MARFAQ» in smaller uppercase letters with
wide letter spacing. Left side: a compact geometric icon mark. Right-to-
left composition. Deep navy #0B1B3B text, medical teal #2E7D6B icon. Flat
vector, white background, generous negative space, perfectly aligned
baselines. No tagline, no decoration, no gradients. Professional brand
identity presentation. --style raw --v 6 --ar 16:9
```

### 6.6 جُمَل النفي (أضفها لأي أداة تدعمها)
```
--no red cross, red crescent, stethoscope, blood drop, caduceus, snake,
heartbeat line, ambulance, 3D, gradient, shadow, glow, bevel, photo,
realistic, cluttered, text artifacts, watermark, mockup, multiple variants
```

---

## 6-أ. اللمسة العراقية — من أين نأخذها

الهدف: شعار **يُعرف أنه عراقي دون أن يكون فلكلوريًا أو سياحيًا**. العناصر أدناه مرتّبة من الأفضل للأضعف لهذا الغرض:

| العنصر | لماذا يصلح | التحذير |
|---|---|---|
| **الإسفين المسماري** (الكتابة المسمارية) | مثلث حاد = أقدم كتابة في العالم، ونشأت في العراق. وشكله **طرف دبّوس الخريطة طبيعيًا** | يجب تجريده تمامًا، لا نسخ رموز حقيقية |
| **التقاء دجلة والفرات** | خطان يلتقيان = جوهر المنصة (الربط). وأصل اسم «بلاد الرافدين» | لا تجعله يشبه شعار شركة مياه |
| **القوس المدبّب الرافديني** (طاق كسرى) | مأوى واحتضان — ومعنى «مَرفَق» | لا تضف تفاصيل آجر واقعية |
| **نجمة عشتار الثمانية** | هندسية، متناظرة، تعمل بأي حجم، وعراقية الأصل | رمز إلهة قديمة — استخدمها كهندسة مجرّدة لا كرمز ديني |
| **زخرفة الآجر البغدادي / الشناشيل** | نسيج خلفي يعطي عراقية دون أن يزاحم الشعار | للخلفية فقط، لا للعلامة نفسها |
| النخلة | معروفة فورًا | **مستهلكة جدًا** — في كل شعار عراقي تقريبًا. تجنّبها |
| المنارة الملوية | مميزة | معقدة ولا تُقرأ عند 16px |

**القاعدة:** العنصر العراقي يدخل كـ**هندسة** لا كـ**رسم**. الفرق بين شعار عالمي المستوى وشعار سياحي.

---

## 6-ب. ثلاثة بروبمتات كاملة — لوحة عرض واحدة لكل مفهوم

كل بروبمت ينتج **صورة واحدة مقسّمة إلى ست لوحات**: الشعار المسطّح · اختبار الأسود · مجسّم ثلاثي الأبعاد · داخل الموقع على شاشة لابتوب · ملصق على ظهر هاتف · ملصق على جهاز طبي.

> ⚠️ **قبل أن تبدأ:** أدوات توليد الصور **تفسد الحروف العربية دائمًا** تقريبًا. لذلك هذه البروبمتات تطلب الأيقونة بلا نص عربي مقروء. بعد اختيار المفهوم، اكتب كلمة «مَرفَق» بنفسك في Illustrator أو Figma بخط Cairo. لا تعتمد على الذكاء الاصطناعي في الحروف العربية.
>
> **أفضل الأدوات لهذه اللوحات:** Midjourney v6 · Ideogram 3 · Google Imagen / Nano Banana (الأفضل للنصوص) · DALL·E 3.

---

### 🟦 البروبمت الأول — «ميم الرافدين»
**الفكرة:** حرف الميم العربي كدبّوس خريطة، وطرفه السفلي إسفين مسماري.
**الشخصية:** حديث، تقني، حاد. الأقرب لشركة تقنية عالمية.

```
A professional brand identity presentation board for an Iraqi healthcare
platform named MARFAQ. One single image, clean light grey studio background,
divided into six evenly spaced panels with thin separators:

PANEL 1 (top left): the flat vector logo mark, large and centered on white —
a geometric Arabic letter Meem whose upper loop is a hollow circle like a map
pin's hole, and whose lower body tapers into a sharp triangular cuneiform
wedge, referencing ancient Mesopotamian writing. Single uniform stroke
weight, rounded joints. Colors: deep navy #0B1B3B with one medical teal
#2E7D6B accent.
PANEL 2 (top center): the exact same mark in solid black on pure white,
small size, monochrome legibility test.
PANEL 3 (top right): a 3D render of the same mark as a thick matte ceramic
object standing upright, soft studio lighting, gentle contact shadow,
shallow depth of field, navy and teal materials.
PANEL 4 (bottom left): a modern laptop on a desk showing an Arabic
right-to-left healthcare dashboard website — a dark navy top navigation bar
with the small logo mark placed on the RIGHT side of the bar, a city map with
teal location markers below it, clean white cards.
PANEL 5 (bottom center): the logo as a die-cut matte vinyl sticker applied to
the back of a dark grey smartphone held in a hand, realistic photo.
PANEL 6 (bottom right): the logo as a small sticker on the white plastic case
of a medical tablet device on a clinic desk, soft natural light.

Behind the whole board, a very faint large-scale geometric Mesopotamian brick
lattice pattern at 5% opacity.

Style: Swiss minimalism, precise geometry, generous negative space,
professional branding case study presentation.
Strictly forbidden: red cross, red crescent, stethoscope, blood drop,
caduceus, snake, date palm, ECG heartbeat line, ambulance illustration,
gradients inside the mark, Arabic calligraphy text, readable paragraphs.
--ar 16:9 --style raw --v 6
```

---

### 🟩 البروبمت الثاني — «ملتقى النهرين»
**الفكرة:** خطان (دجلة والفرات) يلتقيان ويرتفعان ليشكّلا قوسًا رافدينيًا مدبّبًا يحتضن نقطة.
**الشخصية:** دافئ، إنساني، يحكي «المأوى والرفقة». الأقرب لروح الاسم.

```
A professional brand identity presentation board for an Iraqi healthcare
platform named MARFAQ. One single image, warm off-white studio background,
six evenly spaced panels with thin separators:

PANEL 1 (top left): the flat vector logo mark, large and centered — two
smooth flowing curved lines rising from the bottom like two converging
rivers, meeting at the top to form a single pointed Mesopotamian arch
silhouette, sheltering one small solid dot at its center. The two lines never
touch except at the apex, leaving an elegant leaf-shaped negative space.
Uniform stroke, rounded caps. Deep navy #0B1B3B lines, medical teal #2E7D6B
center dot.
PANEL 2 (top center): the same mark in solid black on white at small size,
monochrome legibility test.
PANEL 3 (top right): a 3D render of the mark as a smooth polished sculpture
standing on a plinth, matte navy with a glossy teal sphere at its center,
soft studio lighting, subtle shadow.
PANEL 4 (bottom left): a laptop screen showing an Arabic right-to-left
healthcare website, navy header bar with the small mark on the RIGHT side,
a teal map of a city below, clean cards layout.
PANEL 5 (bottom center): the mark as a glossy die-cut sticker on the back of
a white smartphone lying on a wooden desk, realistic photography.
PANEL 6 (bottom right): the mark as a vinyl decal on the side of a white
medical equipment case in a clinic, soft daylight.

Behind the board, a faint flowing water-line texture at 4% opacity.

Style: elegant minimal branding, organic geometry, calm and reassuring,
professional case study presentation.
Strictly forbidden: red cross, red crescent, stethoscope, blood drop,
caduceus, date palm, ECG line, ambulance, gradients inside the mark,
Arabic calligraphy text, readable paragraphs.
--ar 16:9 --style raw --v 6
```

---

### 🟪 البروبمت الثالث — «شبكة عشتار»
**الفكرة:** نجمة عشتار الثمانية أُعيد بناؤها كشبكة عُقَد متصلة — المستشفى والإسعاف والمصرف.
**الشخصية:** رمزي، مؤسّسي، يوحي بالشبكة الوطنية. الأقرب لشعار جهة رسمية.

```
A professional brand identity presentation board for an Iraqi healthcare
platform named MARFAQ. One single image, cool neutral background, six evenly
spaced panels with thin separators:

PANEL 1 (top left): the flat vector logo mark, large and centered — an
eight-pointed Mesopotamian star of Ishtar reconstructed as a connection
network: eight thin straight lines radiating from a central hub, each line
ending in a small circular node. Three of the eight nodes are filled solid
to suggest three connected services, the rest are hollow outlines. Perfectly
symmetrical, mathematical precision. Deep navy #0B1B3B lines and hollow
nodes, medical teal #2E7D6B for the three filled nodes.
PANEL 2 (top center): the same mark in solid black on white at small size,
monochrome legibility test.
PANEL 3 (top right): a 3D render of the mark as a thin brushed-metal medallion
or pin badge lying at a slight angle, navy anodised finish with teal enamel
nodes, macro studio photography, soft reflections.
PANEL 4 (bottom left): a laptop screen showing an Arabic right-to-left
healthcare dashboard, navy header with the small star mark on the RIGHT side,
a map with teal markers and data cards below.
PANEL 5 (bottom center): the mark as a holographic die-cut sticker on the
back of a black smartphone, realistic product photo.
PANEL 6 (bottom right): the mark laser-etched as a small emblem on a grey
medical device panel, close-up, soft industrial lighting.

Behind the board, a faint tessellated eight-point geometric tile pattern at
5% opacity.

Style: institutional minimalism, ancient geometry meets modern data network,
precise, authoritative, professional branding presentation.
Strictly forbidden: red cross, red crescent, stethoscope, blood drop,
caduceus, snake, date palm, ECG line, religious or mythological figures,
gradients inside the mark, Arabic calligraphy text, readable paragraphs.
--ar 16:9 --style raw --v 6
```

---

### 6-ج. كيف تستخدمها

1. **شغّل البروبمتات الثلاثة** في الأداة نفسها، 4 نتائج لكل واحد = 12 خيارًا.
2. **احكم على اللوحة رقم 2 أولًا** (الأسود الصغير). إن سقط المفهوم هناك فهو ساقط مهما بدا جميلًا في الـ3D.
3. **اختر مفهومًا واحدًا**، ثم أعد تشغيل بروبمته 3–4 مرات بتغييرات صغيرة (`--chaos 15`، أو تبديل «sharp» بـ«rounded») لاستخراج تنويعات.
4. **لا تسلّم مخرج الذكاء الاصطناعي كما هو.** أعد رسمه في Illustrator أو Figma كمسارات نظيفة — مخرجات التوليد ليست متجهية ولا دقيقة هندسيًا.
5. **أضف النص العربي يدويًا** بخط Cairo Bold بعد ذلك.

**لتوليد الأيقونة وحدها بدقة أعلى** (بلا لوحة عرض): خذ وصف PANEL 1 فقط من أي بروبمت، وأضف:
```
isolated on pure white background, single centered icon, no panels,
no mockups, no text, flat vector, --ar 1:1 --style raw --v 6
```

---

## 7. موجز للمصمم البشري

> **المطلوب:** هوية بصرية لمنصة صحية عراقية اسمها «مَرفَق»، تجمع دليل المستشفيات وتنسيق الإسعاف وشبكة مصارف الدم في منتج واحد.
>
> **الجوهر الذي يجب أن يظهر:** المنصة ليست خدمة واحدة بل **رابط** بين ثلاث جهات. والاسم يحمل معنى المنشأة والرِّفق والمرافقة معًا. أقوى اتجاه عندنا: حرف الميم العربي يتشكّل كدبّوس خريطة.
>
> **المطلوب تسليمه:** 3 اتجاهات مبدئية بالأبيض والأسود · ثم تطوير الاتجاه المختار إلى 5 نسخ (أفقية، رأسية، أيقونة، أحادية، معكوسة) · ملف SVG مصدر بمسارات محوّلة · دليل استخدام من صفحتين (المساحة الآمنة، الاستخدامات الممنوعة، الألوان) · التصديرات المذكورة في §5.
>
> **القيود:** لونان من اللوحة المذكورة · يُقرأ عند 16px · ممنوع تمامًا الصليب الأحمر والهلال الأحمر (محميان قانونيًا) وكل الكليشيهات الطبية · اتجاه RTL في القفل الأفقي.

---

## 8. قائمة اختبار قبول الشعار

ضع تصميمك تحت هذه الأسئلة السبعة — إن سقط في واحدة، أعد التصميم:

- [ ] يُقرأ عند **16×16 بكسل** في تبويب المتصفح؟
- [ ] يعمل **بالأسود الكامل** على ورق أبيض؟
- [ ] يعمل **أبيض** على الخلفية الكحلية `#0B1B3B`؟
- [ ] لا يشبه الصليب الأحمر ولا الهلال الأحمر **من أي زاوية**؟
- [ ] يبقى مميّزًا بجانب شعارات صحية أخرى في صف واحد؟
- [ ] يستطيع شخص رسمه من الذاكرة بعد رؤيته مرة؟
- [ ] لا يبدو مخيفًا أو حزينًا لشخص يفتحه في لحظة طوارئ؟

---

## 9. ملاحظة قانونية

قبل اعتماد الشعار نهائيًا: تحقّق من عدم تشابهه مع علامات مسجّلة في العراق، وتجنّب أي شكل قد يوحي بأن المنصة جهة حكومية رسمية أو تابعة لوزارة الصحة ما لم تكن كذلك فعلًا.
