import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getContacts, ContactForm } from "@/data/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/admin/contacts")({
  component: AdminContactsPage,
});

function AdminContactsPage() {
  const [contacts, setContacts] = useState<ContactForm[]>([]);

  useEffect(() => {
    setContacts(getContacts());
  }, []);

  return (
    <>
      <PageHeader title="Contact Submissions" description="Review inquiries from the contact form." />
      
      <Card className="surface-card mt-6">
        <CardHeader>
          <CardTitle className="text-base">All Inquiries</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {contacts.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">No contact submissions yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Company/School</TableHead>
                  <TableHead>Comments</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contacts.sort((a,b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()).map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="whitespace-nowrap">{new Date(c.submittedAt).toLocaleDateString()}</TableCell>
                    <TableCell className="font-medium">{c.firstName} {c.lastName}</TableCell>
                    <TableCell>{c.email}</TableCell>
                    <TableCell><Badge variant="outline">{c.subject || "None"}</Badge></TableCell>
                    <TableCell>{c.companyOrSchool}</TableCell>
                    <TableCell className="max-w-xs truncate" title={c.comments}>{c.comments}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
