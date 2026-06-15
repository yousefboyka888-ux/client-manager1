import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, msg: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, msg: error?.message || 'خطأ غير معروف' };
  }
  componentDidCatch(error, info) {
    console.error('UI error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <div style={{ maxWidth: 400 }}>
            <div style={{ fontSize: 44, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800, marginBottom: 8, color: 'var(--text)' }}>
              حصل خطأ في العرض
            </div>
            <div style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 20 }}>
              جرّب تعمل تحديث للصفحة. لو المشكلة فضلت، سجّل خروج وادخل تاني.
            </div>
            <button className="btn btn-primary" onClick={() => window.location.reload()}>تحديث الصفحة</button>
            <button className="btn" style={{ marginRight: 8 }} onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }}>
              تسجيل خروج
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
