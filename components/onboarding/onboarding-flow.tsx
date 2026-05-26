"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  ACTIVITY_LEVEL_OPTIONS,
  feetInchesToCm,
  GOAL_OPTIONS,
} from "@/lib/calculations";
import { getErrorMessage } from "@/lib/errors";
import type { ActivityLevel, Gender, Goal } from "@/types";
import { AppLogo } from "@/components/shared/app-logo";
import { BilingualHeading, BilingualLabel } from "@/components/onboarding/bilingual-label";
import { ProgressBar } from "@/components/onboarding/progress-bar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const TOTAL_STEPS = 4;

type HeightUnit = "cm" | "ft";

interface OnboardingForm {
  name: string;
  age: string;
  gender: Gender | "";
  heightUnit: HeightUnit;
  heightCm: string;
  heightFeet: string;
  heightInches: string;
  weight: string;
  activityLevel: ActivityLevel | "";
  goal: Goal | "";
  targetWeight: string;
  timelineWeeks: string;
}

const initialForm: OnboardingForm = {
  name: "",
  age: "",
  gender: "",
  heightUnit: "cm",
  heightCm: "",
  heightFeet: "",
  heightInches: "",
  weight: "",
  activityLevel: "",
  goal: "",
  targetWeight: "",
  timelineWeeks: "12",
};

export function OnboardingFlow() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<OnboardingForm>(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const heightInCm = useMemo(() => {
    if (form.heightUnit === "cm") {
      return Number(form.heightCm);
    }
    return feetInchesToCm(Number(form.heightFeet), Number(form.heightInches));
  }, [form.heightCm, form.heightFeet, form.heightInches, form.heightUnit]);

  function validateStep(currentStep: number): string | null {
    switch (currentStep) {
      case 1: {
        if (form.name.trim().length < 2) return "Please enter your name / اپنا نام درج کریں";
        const age = Number(form.age);
        if (!age || age < 13 || age > 120) return "Age must be between 13 and 120";
        if (form.gender !== "male" && form.gender !== "female") {
          return "Please select gender / جنس منتخب کریں";
        }
        if (!heightInCm || heightInCm < 100 || heightInCm > 250) {
          return "Please enter a valid height / درست قد درج کریں";
        }
        const weight = Number(form.weight);
        if (!weight || weight < 30 || weight > 300) {
          return "Please enter a valid weight / درست وزن درج کریں";
        }
        return null;
      }
      case 2:
        if (!form.activityLevel) return "Please select activity level / سرگرمی کی سطح منتخب کریں";
        return null;
      case 3:
        if (!form.goal) return "Please select a goal / اپنا مقصد منتخب کریں";
        return null;
      case 4: {
        const targetWeight = Number(form.targetWeight);
        if (!targetWeight || targetWeight < 30 || targetWeight > 300) {
          return "Please enter a valid target weight / ہدف وزن درج کریں";
        }
        const weeks = Number(form.timelineWeeks);
        if (!weeks || weeks < 1 || weeks > 104) {
          return "Timeline must be 1-104 weeks / مدت 1-104 ہفتے";
        }
        return null;
      }
      default:
        return null;
    }
  }

  function handleNext() {
    const validationError = validateStep(step);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setStep((current) => Math.min(current + 1, TOTAL_STEPS));
  }

  function handleBack() {
    setError(null);
    setStep((current) => Math.max(current - 1, 1));
  }

  async function handleComplete() {
    const validationError = validateStep(4);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          age: Number(form.age),
          gender: form.gender,
          height: heightInCm,
          weight: Number(form.weight),
          activityLevel: form.activityLevel,
          goal: form.goal,
          targetWeight: Number(form.targetWeight),
          timelineWeeks: Number(form.timelineWeeks),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? "Failed to save profile");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to complete onboarding"));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-muted/30 px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-lg space-y-5">
        <AppLogo href="/" />
        <ProgressBar currentStep={step} totalSteps={TOTAL_STEPS} />

        <Card className="border-0 shadow-md sm:border">
          <CardContent className="space-y-6 p-5 sm:p-6">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {step === 1 && <StepPersonalInfo form={form} setForm={setForm} />}
            {step === 2 && <StepActivityLevel form={form} setForm={setForm} />}
            {step === 3 && <StepGoalSelection form={form} setForm={setForm} />}
            {step === 4 && <StepTargetTimeline form={form} setForm={setForm} />}

            <div className="flex gap-3 pt-2">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleBack}
                  disabled={isLoading}
                >
                  <ChevronLeft className="size-4" />
                  Back / واپس
                </Button>
              ) : (
                <div className="flex-1" />
              )}

              {step < TOTAL_STEPS ? (
                <Button type="button" className="flex-1" onClick={handleNext}>
                  Next / آگے
                  <ChevronRight className="size-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  className="flex-1"
                  onClick={handleComplete}
                  disabled={isLoading}
                >
                  {isLoading ? "Saving..." : "Finish / مکمل"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StepPersonalInfo({
  form,
  setForm,
}: {
  form: OnboardingForm;
  setForm: React.Dispatch<React.SetStateAction<OnboardingForm>>;
}) {
  return (
    <div className="space-y-5">
      <BilingualHeading
        en="Personal Info"
        ur="ذاتی معلومات"
        descriptionEn="Tell us about yourself to personalize your plan."
        descriptionUr="اپنا پلان بنانے کے لیے اپنی معلومات دیں۔"
      />

      <div className="space-y-2">
        <BilingualLabel en="Full Name" ur="پورا نام" htmlFor="name" />
        <Input
          id="name"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Ali Khan"
          autoComplete="name"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <BilingualLabel en="Age" ur="عمر" htmlFor="age" />
          <Input
            id="age"
            type="number"
            min={13}
            max={120}
            value={form.age}
            onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
            placeholder="25"
          />
        </div>

        <div className="space-y-2">
          <BilingualLabel en="Gender" ur="جنس" />
          <div className="grid grid-cols-2 gap-2">
            {(["male", "female"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, gender: value }))}
                className={cn(
                  "rounded-lg border px-3 py-2 text-sm transition-colors",
                  form.gender === value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background hover:bg-muted"
                )}
              >
                {value === "male" ? "Male / مرد" : "Female / عورت"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <BilingualLabel en="Height" ur="قد" />
          <div className="flex rounded-lg border p-0.5">
            {(["cm", "ft"] as HeightUnit[]).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => setForm((f) => ({ ...f, heightUnit: unit }))}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  form.heightUnit === unit
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {unit === "cm" ? "cm" : "ft/in"}
              </button>
            ))}
          </div>
        </div>

        {form.heightUnit === "cm" ? (
          <Input
            type="number"
            min={100}
            max={250}
            value={form.heightCm}
            onChange={(e) => setForm((f) => ({ ...f, heightCm: e.target.value }))}
            placeholder="170 cm"
          />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              min={3}
              max={8}
              value={form.heightFeet}
              onChange={(e) => setForm((f) => ({ ...f, heightFeet: e.target.value }))}
              placeholder="Feet / فٹ"
            />
            <Input
              type="number"
              min={0}
              max={11}
              value={form.heightInches}
              onChange={(e) => setForm((f) => ({ ...f, heightInches: e.target.value }))}
              placeholder="Inches / انچ"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <BilingualLabel en="Current Weight (kg)" ur="موجودہ وزن (کلو)" htmlFor="weight" />
        <Input
          id="weight"
          type="number"
          min={30}
          max={300}
          step="0.1"
          value={form.weight}
          onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))}
          placeholder="70 kg"
        />
      </div>
    </div>
  );
}

function StepActivityLevel({
  form,
  setForm,
}: {
  form: OnboardingForm;
  setForm: React.Dispatch<React.SetStateAction<OnboardingForm>>;
}) {
  return (
    <div className="space-y-5">
      <BilingualHeading
        en="Activity Level"
        ur="سرگرمی کی سطح"
        descriptionEn="How active are you on a typical week?"
        descriptionUr="عام ہفتے میں آپ کتنے فعال ہیں؟"
      />

      <div className="space-y-3">
        {ACTIVITY_LEVEL_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setForm((f) => ({ ...f, activityLevel: option.value }))}
            className={cn(
              "w-full rounded-xl border p-4 text-left transition-colors",
              form.activityLevel === option.value
                ? "border-primary bg-primary/5 ring-1 ring-primary"
                : "border-border bg-background hover:bg-muted/50"
            )}
          >
            <p className="font-medium">{option.labelEn}</p>
            <p className="text-sm text-primary">{option.labelUr}</p>
            <p className="mt-1 text-xs text-muted-foreground">{option.descriptionEn}</p>
            <p className="text-xs text-muted-foreground">{option.descriptionUr}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepGoalSelection({
  form,
  setForm,
}: {
  form: OnboardingForm;
  setForm: React.Dispatch<React.SetStateAction<OnboardingForm>>;
}) {
  return (
    <div className="space-y-5">
      <BilingualHeading
        en="Your Goal"
        ur="آپ کا مقصد"
        descriptionEn="What would you like to achieve?"
        descriptionUr="آپ کیا حاصل کرنا چاہتے ہیں؟"
      />

      <div className="space-y-3">
        {GOAL_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setForm((f) => ({ ...f, goal: option.value }))}
            className={cn(
              "w-full rounded-xl border p-4 text-left transition-colors",
              form.goal === option.value
                ? "border-primary bg-primary/5 ring-1 ring-primary"
                : "border-border bg-background hover:bg-muted/50"
            )}
          >
            <p className="font-medium">{option.labelEn}</p>
            <p className="text-sm text-primary">{option.labelUr}</p>
            <p className="mt-1 text-xs text-muted-foreground">{option.descriptionEn}</p>
            <p className="text-xs text-muted-foreground">{option.descriptionUr}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepTargetTimeline({
  form,
  setForm,
}: {
  form: OnboardingForm;
  setForm: React.Dispatch<React.SetStateAction<OnboardingForm>>;
}) {
  return (
    <div className="space-y-5">
      <BilingualHeading
        en="Target & Timeline"
        ur="ہدف اور مدت"
        descriptionEn="Set your target weight and how long you want to reach it."
        descriptionUr="اپنا ہدف وزن اور مدت مقرر کریں۔"
      />

      <div className="space-y-2">
        <BilingualLabel en="Target Weight (kg)" ur="ہدف وزن (کلو)" htmlFor="targetWeight" />
        <Input
          id="targetWeight"
          type="number"
          min={30}
          max={300}
          step="0.1"
          value={form.targetWeight}
          onChange={(e) => setForm((f) => ({ ...f, targetWeight: e.target.value }))}
          placeholder={form.weight || "65 kg"}
        />
      </div>

      <div className="space-y-2">
        <BilingualLabel en="Timeline (weeks)" ur="مدت (ہفتے)" htmlFor="timelineWeeks" />
        <Input
          id="timelineWeeks"
          type="number"
          min={1}
          max={104}
          value={form.timelineWeeks}
          onChange={(e) => setForm((f) => ({ ...f, timelineWeeks: e.target.value }))}
          placeholder="12 weeks / 12 ہفتے"
        />
        <p className="text-xs text-muted-foreground">
          Safe weight loss is about 0.5 kg per week · محفوظ کمی ~0.5 کلو/ہفتہ
        </p>
      </div>
    </div>
  );
}
