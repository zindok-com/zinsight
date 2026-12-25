'use client';

import { useEffect, useState } from 'react';
import { startAuthentication, browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { Fingerprint } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardFooter } from '@/components/ui/card';
import { toast } from 'sonner';
import { safeAdminCallback } from '@/lib/admin-callback';

export function LoginForm() {
    const [step, setStep] = useState<'credentials' | '2fa'>('credentials');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    
    const router = useRouter();
    const searchParams = useSearchParams();
    // 외부 주소로 보내지 않도록 관리자 경로만 허용
    const callbackUrl = safeAdminCallback(searchParams.get('callbackUrl'));
    const expired = searchParams.has('expired');
    const [passkeySupported, setPasskeySupported] = useState(false);

    useEffect(() => {
        setPasskeySupported(browserSupportsWebAuthn());
    }, []);

    // 등록된 기기(패스키)로 로그인: 아이디·비밀번호·OTP 없이 생체인증만
    const handlePasskeyLogin = async () => {
        setLoading(true);
        try {
            const optRes = await fetch('/api/auth/passkey/login/options', { method: 'POST' });
            const optData = await optRes.json();
            if (!optRes.ok) throw new Error(optData.error || '패스키 로그인을 시작하지 못했습니다.');

            let response;
            try {
                response = await startAuthentication({ optionsJSON: optData.options });
            } catch {
                throw new Error('기기 인증이 취소되었습니다.');
            }

            const verRes = await fetch('/api/auth/passkey/login/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ response }),
            });
            const verData = await verRes.json();
            if (!verRes.ok) throw new Error(verData.error || '패스키 로그인에 실패했습니다.');

            toast.success('로그인 성공');
            router.push(callbackUrl);
            router.refresh();
        } catch (error) {
            toast.error((error as Error).message);
        } finally {
            setLoading(false);
        }
    };

    const handleCredentialsSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!username || !password) {
            toast.error("ID와 비밀번호를 입력해주세요.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });

            const data = await res.json();

            if (res.ok) {
                if (data.require2fa) {
                    setStep('2fa');
                    toast.info("Google Authenticator OTP 코드를 입력해주세요.");
                } else {
                    if (data.setupRequired) toast.info('계속하려면 OTP를 등록해 주세요.');
                    router.push(data.setupRequired ? '/admin/settings' : callbackUrl);
                    router.refresh();
                }
            } else {
                toast.error(data.error || "올바르지 않은 ID 또는 비밀번호입니다.");
            }
        } catch (error) {
            toast.error("로그인 중 에러가 발생했습니다.");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handle2faSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!code || code.length !== 6) {
            toast.error("6자리 OTP 코드를 입력해주세요.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/auth/verify-2fa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code }),
            });

            const data = await res.json();

            if (res.ok) {
                toast.success("로그인 성공");
                router.push(callbackUrl);
                router.refresh();
            } else {
                toast.error(data.error || "OTP 코드가 유효하지 않습니다.");
            }
        } catch (error) {
            toast.error("인증 중 에러가 발생했습니다.");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
            <Card className="w-full max-w-[380px] shadow-lg">
                <CardHeader className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight text-center text-slate-800">
                        진사이트 관리자
                    </h1>
                    <CardDescription className="text-center">
                        {step === 'credentials' 
                            ? expired
                                ? '로그인이 끝났습니다. 다시 로그인해 주세요.'
                                : '관리자 ID와 비밀번호를 입력하세요.'
                            : '2차 인증(2FA) 코드를 입력하세요.'
                        }
                    </CardDescription>
                </CardHeader>
                
                {step === 'credentials' ? (
                    <form onSubmit={handleCredentialsSubmit}>
                        <CardContent className="space-y-4">
                            <div className="space-y-1">
                                <label htmlFor="login-username" className="text-xs font-semibold text-slate-600">아이디</label>
                                <Input
                                    id="login-username"
                                    type="text"
                                    autoComplete="username"
                                    placeholder="Username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="text-base"
                                    disabled={loading}
                                    autoFocus
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <label htmlFor="login-password" className="text-xs font-semibold text-slate-600">비밀번호</label>
                                <Input
                                    id="login-password"
                                    type="password"
                                    autoComplete="current-password"
                                    placeholder="Password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="text-base"
                                    disabled={loading}
                                    required
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="flex flex-col gap-2">
                            <Button type="submit" className="w-full h-11 text-base font-semibold" disabled={loading}>
                                {loading ? '확인 중...' : '로그인'}
                            </Button>
                            {passkeySupported && (
                                <Button type="button" variant="outline" className="w-full h-11 gap-2 text-base font-semibold" onClick={handlePasskeyLogin} disabled={loading}>
                                    <Fingerprint className="h-5 w-5" />
                                    등록된 기기로 로그인
                                </Button>
                            )}
                        </CardFooter>
                    </form>
                ) : (
                    <form onSubmit={handle2faSubmit}>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    maxLength={6}
                                    autoComplete="one-time-code"
                                    aria-label="2차 인증 코드 6자리"
                                    placeholder="6-digit Code"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                                    className="text-center text-2xl font-bold tracking-[0.3em] h-12"
                                    disabled={loading}
                                    autoFocus
                                    required
                                />
                                <p className="text-xs text-slate-400 text-center">
                                    Google Authenticator 앱의 번호를 입력해 주세요.
                                </p>
                            </div>
                        </CardContent>
                        <CardFooter className="flex flex-col gap-2">
                            <Button type="submit" className="w-full h-11 text-base font-semibold bg-blue-600 hover:bg-blue-700" disabled={loading}>
                                {loading ? '확인 중...' : '인증하기'}
                            </Button>
                            <Button 
                                type="button" 
                                variant="ghost" 
                                className="w-full text-slate-500 hover:text-slate-700"
                                onClick={() => {
                                    setStep('credentials');
                                    setCode('');
                                }}
                                disabled={loading}
                             >
                                뒤로 가기
                            </Button>
                        </CardFooter>
                    </form>
                )}
            </Card>
        </div>
    );
}
