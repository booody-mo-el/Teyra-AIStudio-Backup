import type { ApiErrorPayload, Language, TransactionType } from '../types/atm';

export const translations = {
  en: {
    brand: 'Teyra',
    brandWordmark: 'teyra.',
    tagline: 'Move money. Move forward.',
    brandSub: 'ATM Banking Simulation',
    simulationBadge: 'Educational Simulation · Demo Data Only',
    simulationDisclaimer:
      'Teyra simulates ATM banking workflows for educational and demonstration purposes using fictional demo data. No real banking transactions occur.',
    languageName: 'English',
    switchLanguage: 'العربية',
    themeLabel: 'Appearance',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    switchToDark: 'Switch to Dark Mode',
    switchToLight: 'Switch to Light Mode',
    backToOverview: 'Back to Overview',
    cancel: 'Cancel',
    confirm: 'Confirm',
    close: 'Close',
    loading: 'Loading...',
    retry: 'Try Again',
    clearFilters: 'Clear Filters',
    loadingAccountsMsg: 'Loading demo accounts...',
    accountsLoadError: 'Could not load demo accounts from the terminal server.',
    noMatchingTransactions: 'No transactions match your current filter or search.',
    depositConfirmedFlow: 'Funds added to your simulated balance',
    withdrawConfirmedFlow: 'Cash dispensed from your simulated balance',
    depositFlowActive: 'Inflow verified · Credited to demo vault',
    withdrawFlowActive: 'Outflow verified · Dispensed from demo vault',
    interactive3dLabel: 'Interactive Liquid Glass Card · Move or click to ripple',
    simulatedRatesNotice: 'Simulated demo exchange rates · Not live market feeds',
    calculatingConversion: 'Calculating simulated rate...',
    skipIntro: 'Skip Intro',
    replayIntroTitle: '404 Cinematic Intro',
    replayIntroDesc: 'Replay the full-screen 404 bar-built brand opening sequence.',
    replayIntroBtn: 'Replay Intro',
    egp: 'EGP',

    // Navigation
    navOverview: 'Account Overview',
    navDeposit: 'Deposit',
    navWithdraw: 'Withdraw & Quick Cash',
    navReceipts: 'Receipts & History',
    navSummary: 'Statistics & Summary',
    navCurrency: 'Currency Conversion',
    navSettings: 'Settings & PIN',
    signOut: 'Eject Card',

    // Login Page
    welcomeTitle: 'Move money. Move forward.',
    welcomeSubtitle:
      'Select a fictional demo card and enter its 4-digit PIN to explore simulated ATM operations.',
    selectAccount: 'Select Demo Card',
    enterPin: 'Security PIN (4 digits)',
    pinPlaceholder: '••••',
    signInBtn: 'Access Terminal',
    authenticating: 'Verifying PIN...',
    accountLockedBadge: 'Card Locked',
    accountActiveBadge: 'Active',
    accountSyncingBadge: 'Syncing...',
    accountOfflineBadge: 'Status Unverified',
    checkingAccount: 'Demo Checking',
    savingsAccount: 'Demo Savings',
    attemptsRemaining: 'Attempts remaining before lock',
    lockedNoticeTitle: 'Demo Card Locked',
    lockedNoticeBody:
      'This simulated card was locked after 3 incorrect PIN attempts to demonstrate security protection.',
    unlockDemoBtn: 'Reset Card Lock (Demo)',
    unlockingDemo: 'Resetting...',
    demoHintTitle: 'Fictional Test Cards',
    demoHintBody: 'Card 1001 (PIN: 1234) or Card 1002 (PIN: 5678)',
    clearPin: 'Clear',
    backspace: 'Delete',
    securityFeatures: [
      'Server-verified PIN simulation with 3-attempt lock',
      '30,000 EGP daily withdrawal limit simulation',
      'Instant digital receipts and EGP currency conversion',
    ],

    // Account Overview
    overviewSubtitle: 'Simulated balance, daily withdrawal limits, and recent terminal activity',
    availableBalance: 'Simulated Balance',
    hideBalance: 'Hide Balance',
    showBalance: 'Show Balance',
    cardHolder: 'Demo Cardholder',
    cardNumber: 'Card Number',
    dailyLimitTitle: 'Daily Withdrawal Limit',
    usedToday: 'Used Today',
    remainingLimit: 'Remaining Today',
    ofLimit: 'of 30,000 EGP',
    quickActions: 'Terminal Services',
    actionDepositDesc: 'Simulate adding funds to your balance',
    actionWithdrawDesc: 'Quick cash or custom withdrawal',
    actionConvertDesc: 'Check simulated EGP exchange rates',
    actionReceiptsDesc: 'View and print simulation slips',
    recentTransactions: 'Recent Activity',
    viewAllReceipts: 'View All Receipts',
    noTransactionsYet: 'No simulated transactions recorded yet.',
    makeFirstTransaction: 'Simulate a Deposit',
    dateColumn: 'Date & Time',
    typeColumn: 'Operation',
    referenceColumn: 'Reference',
    amountColumn: 'Amount',
    balanceAfterColumn: 'Balance After',
    receiptAction: 'Receipt',

    // Deposit Page
    depositTitle: 'Cash Deposit Simulation',
    depositSubtitle:
      'Simulate depositing Egyptian Pounds directly into your demo account with instant confirmation.',
    depositAmountLabel: 'Deposit Amount (EGP)',
    presetAmounts: 'Quick Presets',
    customAmountPlaceholder: 'Enter amount in EGP',
    projectedBalance: 'Projected Balance',
    continueToConfirm: 'Review Deposit',
    maxDepositNote: 'Single simulated deposit limit: 500,000 EGP',

    // Withdraw Page
    withdrawTitle: 'Withdraw & Quick Cash',
    withdrawSubtitle:
      'Simulate dispensing cash quickly or enter a custom amount within the 30,000 EGP daily limit.',
    tabQuickCash: 'Quick Cash',
    tabCustomWithdraw: 'Custom Withdrawal',
    quickCashSubtitle: 'Select a preset denomination for immediate confirmation.',
    withdrawAmountLabel: 'Withdrawal Amount (EGP)',
    continueToWithdrawConfirm: 'Review Withdrawal',
    dailyLimitNotice: 'Daily Limit Guardrail',
    remainingTodayShort: 'Remaining today',
    insufficientFundsHint: 'Requested amount exceeds available demo balance.',
    exceedsDailyLimitHint: 'Requested amount exceeds your remaining daily withdrawal limit.',

    // Confirmation Modal
    confirmTransactionTitle: 'Confirm Simulated Operation',
    confirmTransactionSubtitle: 'Review all details before executing this simulation step.',
    operationTypeLabel: 'Operation',
    currentBalanceLabel: 'Current Balance',
    transactionAmountLabel: 'Amount',
    newBalanceLabel: 'Balance After',
    dailyLimitImpactLabel: 'Daily Limit Remaining After',
    confirmAndExecute: 'Confirm & Execute',
    processingTransaction: 'Processing...',

    // Receipts Page & Card
    receiptsTitle: 'Transaction Details & Receipts',
    receiptsSubtitle: 'Search, inspect, and print official-style simulation receipts.',
    searchReceiptsPlaceholder: 'Search by reference code, terminal, or amount...',
    filterAll: 'All',
    filterDeposits: 'Deposits',
    filterWithdrawals: 'Withdrawals',
    filterQuickCash: 'Quick Cash',
    selectReceiptPrompt: 'Select any transaction to view its simulation receipt.',
    officialReceipt: 'Simulated ATM Receipt (Demo Data)',
    terminalLabel: 'Simulator ID',
    locationLabel: 'Terminal Label',
    referenceLabel: 'Reference Code',
    timestampLabel: 'Date & Time',
    balanceBeforeLabel: 'Balance Before',
    balanceAfterLabel: 'Balance After',
    dailyUsedAfterLabel: 'Daily Limit Used',
    printReceipt: 'Print Receipt',
    copyReference: 'Copy Reference',
    copied: 'Copied',
    newTransactionSuccess: 'Simulated operation completed',
    makeAnother: 'New Operation',

    // Transaction types
    typeDeposit: 'Cash Deposit',
    typeWithdrawal: 'Cash Withdrawal',
    typeQuickCash: 'Quick Cash',

    // Statistics & Summary Page
    summaryTitle: 'Statistics & Account Summary',
    summarySubtitle:
      'Aggregated simulated inflows, outflows, daily limit usage, and CSV export.',
    tabAnalytics: 'Cash Flow & Analytics',
    tabBreakdown: 'Account Breakdown',
    totalDeposited: 'Total Deposited',
    totalWithdrawn: 'Total Withdrawn',
    netCashFlow: 'Net Cash Flow',
    averageTransaction: 'Avg. Operation',
    sevenDayChartTitle: '7-Day Simulated Cash Flow',
    depositsLegend: 'Deposits',
    withdrawalsLegend: 'Withdrawals',
    channelMixTitle: 'Operation Mix',
    standardWithdrawals: 'Standard Withdrawals',
    quickCashWithdrawals: 'Quick Cash Withdrawals',
    largestDeposit: 'Largest Deposit',
    largestWithdrawal: 'Largest Withdrawal',
    totalOperations: 'Total Operations',
    exportCsv: 'Export CSV Statement',

    // Currency Conversion Page
    currencyTitle: 'Currency Conversion',
    currencySubtitle: 'Convert between EGP and major global currencies using simulated rates.',
    amountToConvert: 'Amount',
    fromCurrency: 'From',
    toCurrency: 'To',
    swapCurrencies: 'Swap',
    useFullBalance: 'Use Full Balance',
    convertNow: 'Calculate Conversion',
    convertedResultLabel: 'Converted Equivalent',
    exchangeRateLabel: 'Exchange Rate',
    inverseRateLabel: 'Inverse Rate',
    balanceEquivalentsTitle: 'Simulated Balance Across Currencies',

    // Settings & Change PIN Page
    settingsTitle: 'Settings & Preferences',
    settingsSubtitle:
      'Manage your demo PIN, interface theme, language, and simulation guardrails.',
    tabSecurityPin: 'Change PIN',
    tabPreferences: 'Theme & Language',
    tabPolicies: 'Simulation Rules',
    currentPinLabel: 'Current 4-Digit PIN',
    newPinLabel: 'New 4-Digit PIN',
    confirmPinLabel: 'Confirm New PIN',
    updatePinBtn: 'Update Demo PIN',
    updatingPin: 'Updating PIN...',
    pinUpdatedSuccess: 'Your demo security PIN has been updated.',
    showPinText: 'Show PIN digits',
    hidePinText: 'Hide PIN digits',
    cardholderNameTitle: 'Cardholder Name',
    cardholderNameDesc: 'Update the name shown on your card.',
    cardholderNameEnglish: 'Name in English',
    cardholderNameArabic: 'Name in Arabic',
    saveCardholderName: 'Save Cardholder Name',
    savingCardholderName: 'Saving...',
    cardholderNameSaved: 'Cardholder name updated successfully.',
    cardholderNameRequired: 'Enter the cardholder name in both languages.',
    languageSectionTitle: 'Interface Language',
    languageSectionDesc:
      'Choose your preferred display language. Your selection is saved across visits.',
    themeSectionTitle: 'Color Theme',
    themeSectionDesc: 'Switch between Light and Dark visual themes for Teyra.',
    englishLabel: 'English (LTR)',
    arabicLabel: 'العربية (RTL)',
    policyDailyLimitTitle: 'Daily Withdrawal Cap',
    policyDailyLimitDesc:
      'Combined standard withdrawals and Quick Cash are capped at 30,000 EGP per day.',
    policyPinLockTitle: '3-Attempt Security Lock',
    policyPinLockDesc:
      'Entering an incorrect PIN 3 consecutive times locks the demo card on the server.',

    // Errors
    errors: {
      INVALID_INPUT: 'Please check your submitted input and try again.',
      ACCOUNT_NOT_FOUND: 'Selected demo account was not found.',
      INVALID_PIN: 'Incorrect PIN. Please check your digits and try again.',
      ACCOUNT_LOCKED: 'Demo card locked after 3 incorrect PIN attempts.',
      INVALID_PIN_FORMAT: 'PIN must be exactly 4 numeric digits.',
      INVALID_AMOUNT: 'Please enter a valid positive amount.',
      DEPOSIT_LIMIT_EXCEEDED: 'Maximum single simulated deposit is 500,000 EGP.',
      INSUFFICIENT_FUNDS: 'Insufficient demo funds for this withdrawal.',
      DAILY_LIMIT_EXCEEDED: 'This withdrawal exceeds the 30,000 EGP daily limit.',
      INVALID_CURRENT_PIN: 'Current PIN is incorrect.',
      PIN_MISMATCH: 'New PIN and confirmation do not match.',
      SAME_PIN: 'New PIN must be different from your current PIN.',
      RECEIPT_NOT_FOUND: 'Transaction receipt was not found.',
      UNSUPPORTED_CURRENCY: 'Selected currency is not supported.',
      UNAUTHORIZED: 'Your session has ended. Please sign in again.',
      SESSION_EXPIRED: 'Your simulation session timed out. Please sign in again.',
      NOT_FOUND: 'Requested terminal service was not found.',
      BACKEND_UNAVAILABLE:
        'Banking terminal backend is unreachable. Ensure the Node/Express server is running and serving /api routes.',
      NETWORK_ERROR: 'Connection to the terminal server failed. Please check your connection and retry.',
      INTERNAL_ERROR: 'An unexpected simulator error occurred. Please try again.',
    } as Record<string, string>,
  },
  ar: {
    brand: 'تييرا',
    brandWordmark: 'teyra.',
    tagline: 'حرّك أموالك. انطلق للأمام.',
    brandSub: 'محاكاة الصراف الآلي الرقمي',
    simulationBadge: 'محاكاة تعليمية · بيانات تجريبية فقط',
    simulationDisclaimer:
      'تحاكي منصة تييرا عمليات الصراف الآلي لأغراض تعليمية وتوضيحية باستخدام بيانات تجريبية وهمية. لا تتم أي معاملات مصرفية حقيقية.',
    languageName: 'العربية',
    switchLanguage: 'English',
    themeLabel: 'المظهر',
    lightMode: 'الوضع الفاتح',
    darkMode: 'الوضع الداكن',
    switchToDark: 'تفعيل الوضع الداكن',
    switchToLight: 'تفعيل الوضع الفاتح',
    backToOverview: 'العودة إلى الرئيسية',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    close: 'إغلاق',
    loading: 'جارٍ التحميل...',
    retry: 'إعادة المحاولة',
    clearFilters: 'مسح التصفية',
    loadingAccountsMsg: 'جارٍ تحميل البطاقات التجريبية...',
    accountsLoadError: 'تعذر تحميل البطاقات التجريبية من الخادم.',
    noMatchingTransactions: 'لا توجد عمليات مطابقة لخيارات البحث أو التصفية الحالية.',
    depositConfirmedFlow: 'تمت إضافة المبلغ إلى رصيدك التجريبي',
    withdrawConfirmedFlow: 'تم صرف المبلغ من رصيدك التجريبي',
    depositFlowActive: 'تم توثيق التدفق النقدي الوارد إلى المحفظة التجريبية',
    withdrawFlowActive: 'تم توثيق الصرف النقدي الصادر من المحفظة التجريبية',
    interactive3dLabel: 'بطاقة زجاج سائل تفاعلية · حرّك المؤشر أو انقر لتموّج السطح',
    simulatedRatesNotice: 'أسعار صرف تجريبية للمحاكاة · ليست أسعار سوق مباشرة',
    calculatingConversion: 'جارٍ حساب السعر التجريبي...',
    skipIntro: 'تخطي المقدمة',
    replayIntroTitle: 'المقدمة السينمائية 404',
    replayIntroDesc: 'إعادة عرض تسلسل الافتتاحية السينمائية لعلامة تييرا.',
    replayIntroBtn: 'إعادة عرض المقدمة',
    egp: 'ج.م',

    // Navigation
    navOverview: 'نظرة عامة على الحساب',
    navDeposit: 'إيداع نقدي',
    navWithdraw: 'السحب والسحب السريع',
    navReceipts: 'الإيصالات والسجل',
    navSummary: 'الإحصائيات والملخص',
    navCurrency: 'تحويل العملات',
    navSettings: 'الإعدادات والرقم السري',
    signOut: 'إخراج البطاقة',

    // Login Page
    welcomeTitle: 'حرّك أموالك. انطلق للأمام.',
    welcomeSubtitle:
      'اختر بطاقة تجريبية وهمية وأدخل الرقم السري المكون من ٤ أرقام لاستكشاف محاكاة الصراف الآلي.',
    selectAccount: 'اختر البطاقة التجريبية',
    enterPin: 'الرقم السري (٤ أرقام)',
    pinPlaceholder: '••••',
    signInBtn: 'دخول إلى المحاكاة',
    authenticating: 'جارٍ التحقق...',
    accountLockedBadge: 'البطاقة مقفلة',
    accountActiveBadge: 'نشطة',
    accountSyncingBadge: 'جارٍ التحقق...',
    accountOfflineBadge: 'غير متزامنة',
    checkingAccount: 'حساب جاري تجريبي',
    savingsAccount: 'حساب توفير تجريبي',
    attemptsRemaining: 'المحاولات المتبقية قبل القفل',
    lockedNoticeTitle: 'تم قفل البطاقة التجريبية',
    lockedNoticeBody:
      'تم قفل هذه البطاقة بعد ٣ محاولات إدخال خاطئة للرقم السري لتوضيح آلية الحماية الأمنية.',
    unlockDemoBtn: 'إعادة فتح البطاقة (للتجربة)',
    unlockingDemo: 'جارٍ الفتح...',
    demoHintTitle: 'بطاقات الاختبار الوهمية',
    demoHintBody: 'بطاقة 1001 (الرقم السري: 1234) أو بطاقة 1002 (الرقم السري: 5678)',
    clearPin: 'مسح',
    backspace: 'حذف',
    securityFeatures: [
      'محاكاة التحقق من الخادم مع قفل تلقائي بعد ٣ محاولات خاطئة',
      'حماية حد السحب اليومي حتى ٣٠,٠٠٠ جنيه مصري',
      'إيصالات رقمية فورية ومحاكاة تحويل العملات',
    ],

    // Account Overview
    overviewSubtitle: 'الرصيد التجريبي وحدود السحب اليومي وأحدث عمليات المحاكاة',
    availableBalance: 'الرصيد التجريبي المتاح',
    hideBalance: 'إخفاء الرصيد',
    showBalance: 'إظهار الرصيد',
    cardHolder: 'صاحب البطاقة التجريبية',
    cardNumber: 'رقم البطاقة',
    dailyLimitTitle: 'حد السحب اليومي',
    usedToday: 'المستخدم اليوم',
    remainingLimit: 'المتبقي اليوم',
    ofLimit: 'من ٣٠,٠٠٠ ج.م',
    quickActions: 'خدمات الصراف الآلي',
    actionDepositDesc: 'محاكاة إضافة أموال إلى رصيدك التجريبي',
    actionWithdrawDesc: 'سحب سريع أو تحديد مبلغ مخصص',
    actionConvertDesc: 'استعراض أسعار صرف الجنيه المحاكاة',
    actionReceiptsDesc: 'عرض وطباعة إيصالات المحاكاة',
    recentTransactions: 'أحدث العمليات',
    viewAllReceipts: 'عرض كل الإيصالات',
    noTransactionsYet: 'لا توجد عمليات محاكاة مسجلة حتى الآن.',
    makeFirstTransaction: 'محاكاة إيداع',
    dateColumn: 'التاريخ والوقت',
    typeColumn: 'نوع العملية',
    referenceColumn: 'المرجع',
    amountColumn: 'المبلغ',
    balanceAfterColumn: 'الرصيد بعد',
    receiptAction: 'الإيصال',

    // Deposit Page
    depositTitle: 'محاكاة الإيداع النقدي',
    depositSubtitle: 'قم بمحاكاة إيداع الجنيه المصري في حسابك التجريبي مع تأكيد فوري.',
    depositAmountLabel: 'مبلغ الإيداع (جنيه مصري)',
    presetAmounts: 'مبالغ سريعة',
    customAmountPlaceholder: 'أدخل المبلغ بالجنيه المصري',
    projectedBalance: 'الرصيد المتوقع بعد الإيداع',
    continueToConfirm: 'مراجعة الإيداع',
    maxDepositNote: 'الحد الأقصى للإيداع التجريبي في العملية الواحدة: ٥٠٠,٠٠٠ ج.م',

    // Withdraw Page
    withdrawTitle: 'السحب النقدي والسحب السريع',
    withdrawSubtitle:
      'قم بمحاكاة السحب السريع أو أدخل مبلغاً مخصصاً ضمن حد السحب اليومي البالغ ٣٠,٠٠٠ ج.م.',
    tabQuickCash: 'السحب السريع',
    tabCustomWithdraw: 'سحب مبلغ مخصص',
    quickCashSubtitle: 'اختر فئة نقدية جاهزة للمراجعة الفورية.',
    withdrawAmountLabel: 'مبلغ السحب (جنيه مصري)',
    continueToWithdrawConfirm: 'مراجعة السحب',
    dailyLimitNotice: 'متابعة حد السحب اليومي',
    remainingTodayShort: 'المتبقي اليوم',
    insufficientFundsHint: 'المبلغ المطلوب يتجاوز الرصيد التجريبي المتاح.',
    exceedsDailyLimitHint: 'المبلغ المطلوب يتجاوز المتبقي من حد السحب اليومي.',

    // Confirmation Modal
    confirmTransactionTitle: 'تأكيد عملية المحاكاة',
    confirmTransactionSubtitle: 'يرجى مراجعة كافة التفاصيل قبل تنفيذ خطوة المحاكاة.',
    operationTypeLabel: 'نوع العملية',
    currentBalanceLabel: 'الرصيد الحالي',
    transactionAmountLabel: 'مبلغ العملية',
    newBalanceLabel: 'الرصيد بعد التنفيذ',
    dailyLimitImpactLabel: 'المتبقي من الحد اليومي بعد العملية',
    confirmAndExecute: 'تأكيد وتنفيذ',
    processingTransaction: 'جارٍ التنفيذ...',

    // Receipts Page & Card
    receiptsTitle: 'تفاصيل العمليات والإيصالات',
    receiptsSubtitle: 'ابحث واستعرض واطبع إيصالات المحاكاة لكل عملية.',
    searchReceiptsPlaceholder: 'ابحث برقم المرجع أو الجهاز أو المبلغ...',
    filterAll: 'الكل',
    filterDeposits: 'الإيداعات',
    filterWithdrawals: 'السحوبات',
    filterQuickCash: 'السحب السريع',
    selectReceiptPrompt: 'اختر أي عملية لعرض إيصال المحاكاة الخاص بها.',
    officialReceipt: 'إيصال محاكاة صراف آلي (بيانات تجريبية)',
    terminalLabel: 'معرّف المحاكاة',
    locationLabel: 'وصف الجهاز',
    referenceLabel: 'رقم المرجع',
    timestampLabel: 'التاريخ والوقت',
    balanceBeforeLabel: 'الرصيد قبل العملية',
    balanceAfterLabel: 'الرصيد بعد العملية',
    dailyUsedAfterLabel: 'المستخدم من الحد اليومي',
    printReceipt: 'طباعة الإيصال',
    copyReference: 'نسخ المرجع',
    copied: 'تم النسخ',
    newTransactionSuccess: 'تمت عملية المحاكاة بنجاح',
    makeAnother: 'عملية جديدة',

    // Transaction types
    typeDeposit: 'إيداع نقدي',
    typeWithdrawal: 'سحب نقدي',
    typeQuickCash: 'سحب سريع',

    // Statistics & Summary Page
    summaryTitle: 'الإحصائيات وملخص الحساب',
    summarySubtitle: 'تحليل التدفقات النقدية التجريبية، استخدام الحد اليومي، وتصدير CSV.',
    tabAnalytics: 'التدفقات النقدية والتحليلات',
    tabBreakdown: 'تفاصيل الحساب',
    totalDeposited: 'إجمالي الإيداعات',
    totalWithdrawn: 'إجمالي السحوبات',
    netCashFlow: 'صافي التدفق النقدي',
    averageTransaction: 'متوسط العملية',
    sevenDayChartTitle: 'نشاط التدفق النقدي خلال ٧ أيام',
    depositsLegend: 'الإيداعات',
    withdrawalsLegend: 'السحوبات',
    channelMixTitle: 'توزيع قنوات العمليات',
    standardWithdrawals: 'السحب النقدي العادي',
    quickCashWithdrawals: 'عمليات السحب السريع',
    largestDeposit: 'أكبر إيداع',
    largestWithdrawal: 'أكبر سحب',
    totalOperations: 'إجمالي عدد العمليات',
    exportCsv: 'تصدير كشف CSV',

    // Currency Conversion Page
    currencyTitle: 'تحويل العملات',
    currencySubtitle: 'حول بين الجنيه المصري والعملات العالمية الرئيسية بأسعار الصرف التجريبية.',
    amountToConvert: 'المبلغ',
    fromCurrency: 'من عملة',
    toCurrency: 'إلى عملة',
    swapCurrencies: 'تبديل',
    useFullBalance: 'استخدام كامل الرصيد',
    convertNow: 'احسب التحويل',
    convertedResultLabel: 'القيمة المحولة',
    exchangeRateLabel: 'سعر الصرف',
    inverseRateLabel: 'السعر العكسي',
    balanceEquivalentsTitle: 'معادل رصيدك التجريبي بالعملات المختلفة',

    // Settings & Change PIN Page
    settingsTitle: 'الإعدادات والتفضيلات',
    settingsSubtitle: 'إدارة الرقم السري التجريبي ومظهر الواجهة واللغة وقواعد المحاكاة.',
    tabSecurityPin: 'تغيير الرقم السري',
    tabPreferences: 'المظهر واللغة',
    tabPolicies: 'قواعد المحاكاة',
    currentPinLabel: 'الرقم السري الحالي (٤ أرقام)',
    newPinLabel: 'الرقم السري الجديد (٤ أرقام)',
    confirmPinLabel: 'تأكيد الرقم السري الجديد',
    updatePinBtn: 'تحديث الرقم السري التجريبي',
    updatingPin: 'جارٍ التحديث...',
    pinUpdatedSuccess: 'تم تحديث الرقم السري التجريبي بنجاح.',
    showPinText: 'إظهار الأرقام',
    hidePinText: 'إخفاء الأرقام',
    cardholderNameTitle: 'اسم صاحب البطاقة',
    cardholderNameDesc: 'عدّل الاسم الظاهر على البطاقة.',
    cardholderNameEnglish: 'الاسم بالإنجليزية',
    cardholderNameArabic: 'الاسم بالعربية',
    saveCardholderName: 'حفظ اسم صاحب البطاقة',
    savingCardholderName: 'جارٍ الحفظ...',
    cardholderNameSaved: 'تم تحديث اسم صاحب البطاقة بنجاح.',
    cardholderNameRequired: 'اكتب اسم صاحب البطاقة باللغتين.',
    languageSectionTitle: 'لغة الواجهة',
    languageSectionDesc: 'اختر لغة العرض المفضلة. يتم حفظ اختيارك تلقائياً بين الزيارات.',
    themeSectionTitle: 'مظهر الألوان',
    themeSectionDesc: 'بدّل بين الوضع الفاتح والوضع الداكن لمنصة تييرا.',
    englishLabel: 'English (LTR)',
    arabicLabel: 'العربية (RTL)',
    policyDailyLimitTitle: 'الحد الأقصى للسحب اليومي',
    policyDailyLimitDesc:
      'إجمالي السحب العادي والسحب السريع مقيد بحد أقصى ٣٠,٠٠٠ جنيه مصري يومياً.',
    policyPinLockTitle: 'سياسة القفل بعد ٣ محاولات',
    policyPinLockDesc:
      'إدخال الرقم السري بشكل خاطئ ٣ مرات متتالية يؤدي إلى قفل البطاقة التجريبية على الخادم.',

    // Errors
    errors: {
      INVALID_INPUT: 'يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى.',
      ACCOUNT_NOT_FOUND: 'البطاقة التجريبية المحددة غير موجودة.',
      INVALID_PIN: 'الرقم السري غير صحيح. يرجى التحقق والمحاولة مرة أخرى.',
      ACCOUNT_LOCKED: 'تم قفل البطاقة التجريبية بعد ٣ محاولات خاطئة للرقم السري.',
      INVALID_PIN_FORMAT: 'يجب أن يتكون الرقم السري من ٤ أرقام بالضبط.',
      INVALID_AMOUNT: 'يرجى إدخال مبلغ صحيح أكبر من الصفر.',
      DEPOSIT_LIMIT_EXCEEDED: 'الحد الأقصى للإيداع التجريبي في العملية الواحدة ٥٠٠,٠٠٠ جنيه.',
      INSUFFICIENT_FUNDS: 'الرصيد التجريبي المتاح غير كافٍ لإتمام عملية السحب.',
      DAILY_LIMIT_EXCEEDED: 'مبلغ السحب يتجاوز الحد اليومي المتاح (٣٠,٠٠٠ جنيه).',
      INVALID_CURRENT_PIN: 'الرقم السري الحالي غير صحيح.',
      PIN_MISMATCH: 'الرقم السري الجديد وتأكيده غير متطابقين.',
      SAME_PIN: 'يجب أن يكون الرقم السري الجديد مختلفاً عن الرقم الحالي.',
      RECEIPT_NOT_FOUND: 'لم يتم العثور على إيصال العملية المطلوب.',
      UNSUPPORTED_CURRENCY: 'العملة المختارة غير مدعومة.',
      UNAUTHORIZED: 'انتهت جلسة المحاكاة. يرجى تسجيل الدخول مجدداً.',
      SESSION_EXPIRED: 'انتهت صلاحية جلسة المحاكاة. يرجى تسجيل الدخول مجدداً.',
      NOT_FOUND: 'الخدمة المطلوبة غير متوفرة على الخادم.',
      BACKEND_UNAVAILABLE:
        'خادم الصراف الآلي غير متصل حالياً. تأكد من تشغيل خادم Node/Express وتوجيه مسارات /api.',
      NETWORK_ERROR: 'تعذر الاتصال بخادم المحاكاة. يرجى التحقق والمحاولة مرة أخرى.',
      INTERNAL_ERROR: 'حدث خطأ غير متوقع في نظام المحاكاة. يرجى المحاولة مرة أخرى.',
    } as Record<string, string>,
  },
} as const;

export function formatMoney(amount: number, lang: Language, currencyCode = 'EGP'): string {
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  if (currencyCode === 'EGP') {
    return `${formatted} ${lang === 'ar' ? 'ج.م' : 'EGP'}`;
  }
  return `${formatted} ${currencyCode}`;
}

export function formatShortNumber(amount: number, lang: Language): string {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', {
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(iso: string, lang: Language): string {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function formatShortDate(isoDate: string, lang: Language): string {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${isoDate}T12:00:00Z`));
}

export function getTransactionTypeLabel(type: TransactionType, lang: Language): string {
  const t = translations[lang];
  if (type === 'deposit') return t.typeDeposit;
  if (type === 'quick_cash') return t.typeQuickCash;
  return t.typeWithdrawal;
}

export function translateError(error: ApiErrorPayload | null | undefined, lang: Language): string {
  const t = translations[lang];
  if (!error) return t.errors.INTERNAL_ERROR;
  const base = t.errors[error.errorCode] ?? error.message ?? t.errors.INTERNAL_ERROR;

  if (error.errorCode === 'INVALID_PIN' && typeof error.attemptsRemaining === 'number') {
    return `${base} (${t.attemptsRemaining}: ${error.attemptsRemaining})`;
  }
  if (
    error.errorCode === 'DAILY_LIMIT_EXCEEDED' &&
    typeof error.remainingDailyLimit === 'number'
  ) {
    return `${base} (${t.remainingLimit}: ${formatMoney(error.remainingDailyLimit, lang)})`;
  }
  return base;
}
