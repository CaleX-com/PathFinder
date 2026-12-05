import { requireSession } from "@/lib/auth";
import { getProfile } from "@/modules/profiles/queries";
import { upsertProfileAction } from "@/modules/profiles/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default async function ProfilePage() {
  const session = await requireSession();
  const profile = await getProfile(session.user.id);

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Your profile</h1>
        <p className="text-[hsl(var(--muted-foreground))] mt-1">
          Keep this up to date to get accurate eligibility results.
        </p>
      </div>

      <form action={upsertProfileAction}>
        <Card>
          <CardHeader>
            <CardTitle>Personal details</CardTitle>
            <CardDescription>Nationality and residence affect eligibility checks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="userType">I am a</Label>
                <select
                  id="userType"
                  name="userType"
                  defaultValue={profile?.userType ?? ""}
                  className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--secondary))] px-3 py-2 text-sm text-[hsl(var(--foreground))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
                >
                  <option value="">Select...</option>
                  <option value="undergraduate">Undergraduate</option>
                  <option value="recent_graduate">Recent graduate</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="nyscStatus">NYSC status</Label>
                <select
                  id="nyscStatus"
                  name="nyscStatus"
                  defaultValue={profile?.nyscStatus ?? ""}
                  className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--secondary))] px-3 py-2 text-sm text-[hsl(var(--foreground))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
                >
                  <option value="">Not specified</option>
                  <option value="not_applicable">Not applicable</option>
                  <option value="awaiting">Awaiting call-up</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="nationality">Nationality (2-letter code)</Label>
                <Input
                  id="nationality"
                  name="nationality"
                  placeholder="e.g. NG"
                  maxLength={2}
                  defaultValue={profile?.nationality ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="countryOfResidence">Country of residence</Label>
                <Input
                  id="countryOfResidence"
                  name="countryOfResidence"
                  placeholder="e.g. NG"
                  maxLength={2}
                  defaultValue={profile?.countryOfResidence ?? ""}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Education</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="institutionName">Institution</Label>
                <Input
                  id="institutionName"
                  name="institutionName"
                  placeholder="University name"
                  defaultValue={profile?.institutionName ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="courseField">Course / field of study</Label>
                <Input
                  id="courseField"
                  name="courseField"
                  placeholder="e.g. Computer Science"
                  defaultValue={profile?.courseField ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="academicLevel">Academic level</Label>
                <select
                  id="academicLevel"
                  name="academicLevel"
                  defaultValue={profile?.academicLevel ?? ""}
                  className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--secondary))] px-3 py-2 text-sm text-[hsl(var(--foreground))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
                >
                  <option value="">Select level...</option>
                  {["ND", "HND", "BSc", "BA", "BEng", "BTech", "MSc", "MA", "MEng", "PhD"].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="graduationYear">Graduation year</Label>
                <Input
                  id="graduationYear"
                  name="graduationYear"
                  type="number"
                  placeholder="e.g. 2026"
                  min={2000}
                  max={2040}
                  defaultValue={profile?.graduationYear ?? ""}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Career goals</CardTitle>
            <CardDescription>Describe what you&apos;re working towards</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              id="careerGoals"
              name="careerGoals"
              placeholder="e.g. I want to work in software engineering and AI research..."
              rows={4}
              defaultValue={profile?.careerGoals ?? ""}
            />
          </CardContent>
        </Card>

        <div className="mt-6">
          <Button type="submit" className="w-full sm:w-auto">Save profile</Button>
        </div>
      </form>
    </div>
  );
}
