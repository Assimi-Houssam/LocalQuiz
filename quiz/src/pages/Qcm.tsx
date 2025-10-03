import { useEffect, useState } from "react";
import Question from "../components/Question";
import type { Answer } from "../App";
import MultipleAnswers from "../components/Answaersm";

interface ChoiceOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface RuleQuestion {
  title: string;
  questionNumber: number;
  imageUrl: string;
  choice: ChoiceOption[];
}
type Choices = RuleQuestion[];

interface Props {
  setAnswer: (
    ruleIndex: number,
    qIndex: number,
    value: boolean
  ) => Promise<Answer[][]>;
  questions: (boolean | null)[];
  choices: Choices;
  title: string;
  regleIndex?: number;
  onRuleComplete?: (updatedRules: Answer[][]) => void;
  rule: Answer[][];
  arabic?: boolean;
}

export default function Qcm({
  setAnswer,
  questions,
  title,
  choices,
  regleIndex,
  onRuleComplete,
  rule,
}: Props) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    function check(){
      setIsLoading(true);
      console.log("Checking questions:", questions);
      if (questions.every((q) => q === true)) {
        onRuleComplete?.(rule);
        return;
      }
      setIsLoading(false);
    }
    check();

  }, [title, questions]);



  const handleNext = async (
    _selectedAnswer: string[] | null,
    isCorrect: boolean
  ) => {
    const updatedRules = await setAnswer(
      regleIndex ? regleIndex - 1 : 0,
      currentQuestionIndex,
      isCorrect
    );
    if (currentQuestionIndex < choices.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
        setCurrentQuestionIndex(0);
        onRuleComplete?.( updatedRules);
    }
  };

 

  const currentQuestion = choices[currentQuestionIndex];

  if (isLoading) {
    return (
      <div className="p-4 flex justify-center items-center min-h-screen">
        <div className="text-xl font-bold">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4 flex justify-center">{title}</h1>

      <Question
        title={currentQuestion.title}
        imageUrl={currentQuestion.imageUrl}
        questionNumber={currentQuestion.questionNumber}
      />

      <MultipleAnswers
        choices={currentQuestion.choice}
        onNext={handleNext}
        questionNumber={currentQuestion.questionNumber}
      />
    </div>
  );
}
