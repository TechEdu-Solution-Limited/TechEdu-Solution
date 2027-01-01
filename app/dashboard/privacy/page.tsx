"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import LegalNoticeLinks from "@/components/legal/LegalNoticeLinks";
import CookieSettingsButton from "@/components/legal/CookieSettingsButton";
import Link from "next/link";

function PrivacyPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Privacy</h1>
      <Card>
        <CardHeader>
          <CardTitle>Privacy Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Manage your data and privacy settings here.</p>
          <LegalNoticeLinks includeTerms className="mt-3 text-sm text-gray-700" />
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-[#011F72]">
            <Link href="/cookie-policy" className="underline">Cookie Policy</Link>
            <CookieSettingsButton />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default PrivacyPage;
