import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { addContact } from "@/data/db";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [{ title: "Contact Us — CareerBridge" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    subject: "",
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    companyOrSchool: "",
    title: "",
    comments: "",
    howDidYouHear: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({ ...prev, subject: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.email || !formData.comments) {
      toast.error("Please fill in required fields (First Name, Email, Comments).");
      return;
    }

    addContact({
      id: Math.random().toString(36).substr(2, 9),
      ...formData,
      submittedAt: new Date().toISOString(),
    });

    toast.success("Form submitted successfully!");
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] font-sans py-12 px-6 flex justify-center">
      <div className="max-w-4xl w-full bg-white rounded-lg shadow-sm border relative">
        <Link to="/" className="absolute right-4 top-4 text-slate-500 hover:text-slate-800">
          <X className="size-6" />
        </Link>
        <div className="p-8 md:p-12">
          <h1 className="text-3xl font-bold text-[#1e275d] mb-4">Contact Form</h1>
          <p className="text-slate-600 mb-2 text-sm md:text-base">
            Please complete the form below with any questions regarding mentor/student applications, corporate sponsorship, or the GMI model.
          </p>
          <p className="text-slate-600 mb-8 text-sm md:text-base">
            A GMI team member will contact you soon.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Select onValueChange={handleSelectChange} value={formData.subject}>
                <SelectTrigger className="w-full h-12 text-base">
                  <SelectValue placeholder="Subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mentor Application">Mentor Application</SelectItem>
                  <SelectItem value="Student Application">Student Application</SelectItem>
                  <SelectItem value="Corporate Sponsorship">Corporate Sponsorship</SelectItem>
                  <SelectItem value="General Inquiry">General Inquiry</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                name="firstName"
                placeholder="First Name"
                value={formData.firstName}
                onChange={handleChange}
                className="h-12 text-base"
              />
              <Input
                name="lastName"
                placeholder="Last Name"
                value={formData.lastName}
                onChange={handleChange}
                className="h-12 text-base"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                name="email"
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                className="h-12 text-base"
              />
              <Input
                name="phoneNumber"
                type="tel"
                placeholder="Phone Number"
                value={formData.phoneNumber}
                onChange={handleChange}
                className="h-12 text-base"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                name="companyOrSchool"
                placeholder="Company or School"
                value={formData.companyOrSchool}
                onChange={handleChange}
                className="h-12 text-base"
              />
              <Input
                name="title"
                placeholder="Title"
                value={formData.title}
                onChange={handleChange}
                className="h-12 text-base"
              />
            </div>

            <div>
              <Textarea
                name="comments"
                placeholder="Comments / Questions"
                value={formData.comments}
                onChange={handleChange}
                className="min-h-[120px] text-base resize-none"
              />
            </div>

            <div>
              <Input
                name="howDidYouHear"
                placeholder="How did you hear about GMI?"
                value={formData.howDidYouHear}
                onChange={handleChange}
                className="h-12 text-base"
              />
            </div>

            <div>
              <Button type="submit" className="bg-[#1e275d] hover:bg-[#151c4a] text-white px-8 h-12 text-base font-semibold rounded-md">
                Submit
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
