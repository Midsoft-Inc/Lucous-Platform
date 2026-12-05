"use client";

import { useState } from "react";
import { toast } from "@/lib/client/toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PasswordInput } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { OtpInput } from "@/components/ui/otp-input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function StyleguideInteractive() {
  const [otp, setOtp] = useState("");
  const [agreed, setAgreed] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-3xl">Interactive</h2>
      <Field label="Password" htmlFor="sg-pass">
        <PasswordInput id="sg-pass" defaultValue="Lucous@2026" />
      </Field>
      <div className="flex flex-col gap-2">
        <Label>One-time code</Label>
        <OtpInput value={otp} onChange={setOtp} onComplete={(v) => toast.success(`Code entered: ${v}`)} />
      </div>
      <div className="flex items-center gap-3">
        <Checkbox id="sg-terms" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} />
        <Label htmlFor="sg-terms" className="font-normal text-muted">
          I agree to the Terms &amp; Conditions
        </Label>
      </div>
      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="submitted">Submitted</TabsTrigger>
          <TabsTrigger value="graded">Graded</TabsTrigger>
        </TabsList>
        <TabsContent value="pending" className="text-sm text-muted">3 assignments due this week.</TabsContent>
        <TabsContent value="submitted" className="text-sm text-muted">Waiting for your teacher.</TabsContent>
        <TabsContent value="graded" className="text-sm text-muted">All caught up.</TabsContent>
      </Tabs>
      <div className="flex flex-wrap gap-3">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary">Open dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Assignment details</DialogTitle>
              <DialogDescription>Dialogs use a blurred overlay and a soft rounded card.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button>Got it</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button variant="secondary" onClick={() => toast("Saved", { description: "Your changes are live." })}>
          Show toast
        </Button>
      </div>
    </div>
  );
}
