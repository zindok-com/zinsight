export default function OrgRegisterCompletePage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="max-w-md w-full text-center space-y-5 bg-white rounded-2xl shadow-sm p-10">
                <h1 className="text-2xl font-bold text-gray-900">등록 신청을 받았습니다</h1>
                <p className="text-sm text-gray-500 leading-relaxed">
                    담당자가 검토한 뒤 기업 프로필로 등록합니다.
                    <br />
                    영업일 기준 1~2일 안에 처리합니다.
                </p>
                <div className="pt-2 p-4 bg-blue-50 rounded-xl text-xs text-blue-700 text-left space-y-1">
                    <p className="font-semibold">안내</p>
                    <p>• 등록되면 기업 프로필에서 확인할 수 있습니다.</p>
                    <p>• 정보 수정이 필요하면 담당자에게 직접 문의해 주세요.</p>
                </div>
            </div>
        </div>
    );
}