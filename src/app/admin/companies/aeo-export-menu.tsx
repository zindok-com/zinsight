'use client';

import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

/** AEO 검증(aeo-check)용 전체 조직 데이터. CSV 앞 8열은 aeo-check data/orgs.csv와 같은 순서 */
export function AeoExportMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Download className="w-4 h-4" />
          AEO 내보내기
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <a href="/admin/companies/aeo-export?format=csv" download>CSV · 조직 요약</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href="/admin/companies/aeo-export?format=json" download>JSON · 프로필·채널·기사 상세</a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
