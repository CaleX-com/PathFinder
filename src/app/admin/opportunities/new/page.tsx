import { requireAdmin } from "@/lib/auth";
import { createOpportunityAction as _createOpportunityAction } from "@/modules/opportunities/actions";
import { getAllCategories } from "@/modules/opportunities/queries";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

async function createOpportunityFormAction(formData: FormData): Promise<void> {
  "use server";
  const input = {
    title: formData.get("title") as string,
    slug: formData.get("slug") as string,
    description: (formData.get("description") as string) || undefined,
    categoryId: formData.get("categoryId") as string,
    deliveryMode: (formData.get("deliveryMode") as string) || undefined,
    officialUrl: (formData.get("officialUrl") as string) || undefined,
    applicationUrl: (formData.get("applicationUrl") as string) || undefined,
    deadline: formData.get("deadline") ? new Date(formData.get("deadline") as string) : undefined,
    deadlineTimezone: (formData.get("deadlineTimezone") as string) || undefined,
    deadlineIsRolling: false,
    isSiwesRelevant: false,
  };
  const result = await _createOpportunityAction(input);
  if ("id" in result && result.id) redirect(`/admin/opportunities/${result.id}`);
  redirect("/admin");
}
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default async function NewOpportunityPage() {
  await requireAdmin();
  const categories = await getAllCategories();

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold">Add opportunity</h1>

      <form action={createOpportunityFormAction}>
        <Card>
          <CardHeader><CardTitle>Basic details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input id="title" name="title" required placeholder="Opportunity title" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug *</Label>
              <Input id="slug" name="slug" required placeholder="url-safe-slug" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="categoryId">Category *</Label>
              <select
                id="categoryId"
                name="categoryId"
                required
                className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--secondary))] px-3 py-2 text-sm text-[hsl(var(--foreground))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
              >
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" rows={5} placeholder="Describe the opportunity..." />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="officialUrl">Official URL</Label>
                <Input id="officialUrl" name="officialUrl" type="url" placeholder="https://..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="applicationUrl">Application URL</Label>
                <Input id="applicationUrl" name="applicationUrl" type="url" placeholder="https://..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline</Label>
                <Input id="deadline" name="deadline" type="datetime-local" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deadlineTimezone">Deadline timezone</Label>
                <Input id="deadlineTimezone" name="deadlineTimezone" placeholder="e.g. Africa/Lagos" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deliveryMode">Delivery mode</Label>
                <select
                  id="deliveryMode"
                  name="deliveryMode"
                  className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--secondary))] px-3 py-2 text-sm text-[hsl(var(--foreground))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
                >
                  <option value="">Not specified</option>
                  <option value="remote">Remote</option>
                  <option value="in_person">In person</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 flex gap-3">
          <Button type="submit">Save as draft</Button>
          <Button type="button" variant="outline" onClick={() => history.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
