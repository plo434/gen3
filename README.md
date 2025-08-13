# 🚀 Server Directory - End-to-End Encrypted Messaging System

هذا المجلد يحتوي على جميع الأكواد الخاصة بالسيرفر في نظام الرسائل المشفرة من طرف إلى طرف.

## 📁 هيكل المجلد

```
server/
├── README.md                    # هذا الملف - دليل السيرفر
├── package.json                 # تبعيات السيرفر
├── advanced-simple-server.js    # السيرفر الرئيسي
├── hybrid_bridge.js            # الجسر الهجين بين Node.js و Rust
├── crypto/                      # نظام التشفير
│   └── key-exchange.js         # نظام تبادل المفاتيح
├── services/                    # خدمات السيرفر
│   ├── cryptoService.js        # خدمة التشفير
│   └── messageService.js       # خدمة الرسائل
└── node_modules/                # التبعيات المثبتة
```

## 🔐 الميزات الرئيسية

### 1. **التشفير من طرف إلى طرف (End-to-End Encryption)**
- **تبادل المفاتيح**: يتم عبر السيرفر كوسيط
- **تشفير الرسائل**: يتم على جهاز العميل
- **السيرفر**: يعمل كموجه فقط ولا يرى محتوى الرسائل

### 2. **نظام تبادل المفاتيح**
- **RSA-4096**: للتشفير غير المتماثل
- **AES-256-GCM**: للتشفير المتماثل
- **مفاتيح الجلسة**: فريدة لكل محادثة
- **إدارة آمنة**: للمفاتيح المشفرة

### 3. **المصادقة والأمان**
- **JWT**: للمصادقة
- **bcrypt**: لتشفير كلمات المرور
- **CORS**: لدعم الواجهات الأمامية
- **Rate Limiting**: لحماية من الهجمات

### 4. **قاعدة البيانات**
- **GunDB**: قاعدة بيانات زمنية حقيقية
- **تخزين في الذاكرة**: للبيانات المؤقتة
- **مزامنة**: بين المستخدمين

## 🛠️ التثبيت والتشغيل

### 1. **تثبيت التبعيات**
```bash
cd server
npm install
```

### 2. **تشغيل السيرفر**
```bash
# التشغيل العادي
npm start

# التشغيل في وضع التطوير
npm run dev

# اختبار السيرفر
npm test
```

### 3. **متغيرات البيئة**
```bash
# إنشاء ملف .env
PORT=8080
JWT_SECRET=your-super-secret-key-here
NODE_ENV=production
```

## 📡 API Endpoints

### **المصادقة**
- `POST /api/auth/register` - تسجيل مستخدم جديد
- `POST /api/auth/login` - تسجيل دخول

### **تبادل المفاتيح**
- `POST /api/crypto/initiate-exchange` - بدء تبادل المفاتيح
- `POST /api/crypto/complete-exchange` - إكمال تبادل المفاتيح
- `GET /api/crypto/session-key` - الحصول على مفتاح الجلسة

### **الرسائل**
- `POST /api/messages` - إرسال رسالة مشفرة
- `GET /api/messages` - استرجاع الرسائل
- `DELETE /api/messages` - حذف رسالة

### **إدارة المستخدمين**
- `POST /api/users` - إنشاء مستخدم
- `GET /api/users` - قائمة المستخدمين

### **صندوق الوارد**
- `GET /api/inbox` - رسائل الوارد
- `DELETE /api/inbox` - مسح صندوق الوارد

### **معلومات النظام**
- `GET /api/health` - فحص صحة النظام
- `GET /api/crypto/info` - معلومات نظام التشفير
- `GET /api/crypto/stats` - إحصائيات التشفير

## 🔑 كيف يعمل التشفير

### 1. **تبادل المفاتيح**
```
المستخدم A → السيرفر → المستخدم B
     ↓           ↓         ↓
  مفتاح عام   وسيط      مفتاح عام
```

### 2. **إرسال الرسائل**
```
1. العميل A يشفر الرسالة بـ AES-256-GCM
2. العميل A يرسل الرسالة المشفرة للسيرفر
3. السيرفر يوجه الرسالة للعميل B
4. العميل B يفك تشفير الرسالة
```

### 3. **أمان النظام**
- **السيرفر**: لا يرى محتوى الرسائل
- **المفاتيح**: مشفرة ومحمية
- **الجلسات**: فريدة ومؤقتة
- **المصادقة**: JWT آمن

## 🏗️ البنية التقنية

### **الطبقات (Layers)**
1. **HTTP Server**: معالجة الطلبات
2. **API Router**: توجيه الطلبات
3. **Services**: منطق الأعمال
4. **Crypto Engine**: محرك التشفير
5. **Database**: GunDB + Memory Storage

### **التدفق (Flow)**
```
Client Request → HTTP Server → API Router → Service → Response
                    ↓
              Authentication
                    ↓
              Business Logic
                    ↓
              Database/Storage
```

## 🔧 التخصيص والإعداد

### **تغيير المنفذ**
```javascript
// في advanced-simple-server.js
const PORT = process.env.PORT || 8080;
```

### **تغيير خوارزمية التشفير**
```javascript
// في crypto/key-exchange.js
this.algorithm = 'aes-256-gcm'; // أو 'aes-256-cbc'
```

### **إضافة خوارزميات جديدة**
```javascript
// في hybrid_bridge.js
async encryptWithCustomAlgorithm(message, key) {
    // تنفيذ الخوارزمية الجديدة
}
```

## 📊 المراقبة والإحصائيات

### **Health Check**
```bash
curl http://localhost:8080/api/health
```

### **معلومات التشفير**
```bash
curl http://localhost:8080/api/crypto/info
```

### **إحصائيات التشفير**
```bash
curl http://localhost:8080/api/crypto/stats
```

## 🚨 حل المشاكل

### **مشاكل شائعة**

1. **خطأ في التبعيات**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **خطأ في المنفذ**
   ```bash
   # تغيير المنفذ
   PORT=3000 npm start
   ```

3. **خطأ في JWT**
   ```bash
   # إعادة تعيين المفتاح
   JWT_SECRET=new-secret-key npm start
   ```

### **السجلات (Logs)**
```bash
# مراقبة السجلات
tail -f server.log

# تصفية السجلات
grep "ERROR" server.log
```

## 🔒 الأمان

### **أفضل الممارسات**
1. **تغيير JWT_SECRET** في الإنتاج
2. **استخدام HTTPS** في الإنتاج
3. **تفعيل Rate Limiting**
4. **مراقبة السجلات** بانتظام
5. **تحديث التبعيات** دورياً

### **إعدادات الأمان**
```javascript
// CORS
res.setHeader('Access-Control-Allow-Origin', '*');

// Security Headers
res.setHeader('X-Content-Type-Options', 'nosniff');
res.setHeader('X-Frame-Options', 'DENY');
```

## 🚀 النشر

### **Docker**
```bash
# بناء الصورة
npm run docker:build

# تشغيل الحاوية
npm run docker
```

### **Heroku**
```bash
# إعداد Heroku
heroku create your-app-name
heroku config:set NODE_ENV=production
git push heroku main
```

### **Railway**
```bash
# رفع إلى Railway
railway login
railway up
```

## 📚 المراجع

- [Node.js Documentation](https://nodejs.org/docs/)
- [GunDB Documentation](https://gun.eco/docs/)
- [JWT Documentation](https://jwt.io/)
- [Crypto Node.js](https://nodejs.org/api/crypto.html)

## 🤝 المساهمة

للمساهمة في تطوير السيرفر:

1. Fork المشروع
2. إنشاء فرع جديد
3. إجراء التغييرات
4. إرسال Pull Request

## 📄 الترخيص

هذا المشروع مرخص تحت رخصة MIT.

---

**ملاحظة**: هذا السيرفر مصمم للعمل مع نظام التشفير من طرف إلى طرف. تأكد من أن العميل يدعم نفس البروتوكولات.
