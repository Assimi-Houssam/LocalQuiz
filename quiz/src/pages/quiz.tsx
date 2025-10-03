import { useEffect, useState } from "react";
import Regles from "../pages/Regles";
import Define from "../pages/Define";
import { choices_ar, choices_fr } from "../utils/Corected1";

import { titles_ar, titles_fr } from "../utils/titles";
import Qcm from "./Qcm";

export type Answer = boolean | null;


type Motif =
  | ""
  | "Nouveau recrue"
  | "recyclage"
  | "Soutraitant"
  | "anapec"
  | "interimaire";

export interface define {
  name: string;
  company: string;
  cin: string;
  motif: Motif;
}

function Quiz({ langue }: { langue: string }) {
  const [finished, setfinished] = useState(false);
  const choice = langue === "ar" ? choices_ar : choices_fr;
  const titles = langue === "ar" ? titles_ar : titles_fr;
  const QUESTIONS_PER_RULE1 = [4, 14, 4, 6, 9, 6, 7, 8, 4, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  const [rules, setRules] = useState<Answer[][]>(() =>
    QUESTIONS_PER_RULE1.map((count) => Array(count).fill(false))
  );
  const [retrycount, setRetrycount] = useState(0);
  const [retry, setRetry] = useState(false);
  const [_dfine, setDefine] = useState<define>({
    name: "",
    company: "",
    cin: "",
    motif: "",
  });
  const [currentRuleIndex, setCurrentRuleIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const urlParams = new URLSearchParams(window.location.search);
  const myParam = urlParams.get("sessionId");
  const url = window.location.origin;
  const otherqcmColumns = [
    "qcm1",
    "qcm2",
    "qcm3",
    "qcm4",
    "qcm5",
    "qcm6",
    "qcm7",
    "qcm8",
    "qcm9",
    "qcm10",
  ] as const;
  const lsgrcolumns = [
    "lsgr1",
    "lsgr2",
    "lsgr3",
    "lsgr4",
    "lsgr5",
    "lsgr6",
    "lsgr7",
    "lsgr8",
    "lsgr9",
    "lsgr10",
  ] as const;
  

  useEffect(() => {
    console.log("Current Rule:", rules);
  }, []);

  const fetchData = async (data: define) => {
    console.log("Fetching data with define:", data)
    setDefine(data);
    setCurrentRuleIndex(0);
    try {
      setLoading(true);
      const payload = {
        sessionId: myParam,
        define: data,
      };
      const response = await fetch(`${url}/participant-info`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.status === 200) {
        const respData = await response.json();
        const lsgrdata = respData.lsgr[0];
        const rulestemp = [...rules];
        lsgrcolumns.forEach((column, index) => {
          if (lsgrdata[column] === true) {
            rulestemp[index].fill(true);
          }
        });
        const otherqcmdata = respData.otherqcm[0];
        console.log("Other QCM data:", otherqcmdata);
        otherqcmColumns.forEach((column, index) => {
          if (otherqcmdata[column] === true) {
            console.log(`Other QCM ${column} is true at index ${index}`);
            rulestemp[index + 10].fill(true);
          }
        });
        setRules(rulestemp);
        setLoading(false);
        console.log("Fetched and updated rules:", rules);
      } else {
        setLoading(false);
      }
    } catch (err) {
      console.error("Network or server error", err);
    }
  };

  const setAnswer = (
    ruleIndex: number,
    qIndex: number,
    value: boolean
  ): Promise<Answer[][]> => {

    return new Promise<Answer[][]>((resolve) => {
      setRules((prev) => {
        const copy = prev.map((row) => row.slice());
        copy[ruleIndex][qIndex] = value;
        resolve(copy);
        return copy;
      });
    });
  };

  const handleretry = (result: boolean) => {
    if (retrycount < 3 && !result) {
      console.log("Retrying... attempt", retrycount + 1);
      setRetrycount(retrycount + 1);
      setRetry(true);
      return true;
    }
    return false;
  };

  const handleRuleComplete = async (
    updatedrules: Answer[][]
  ) => {
    // Move to next rule if available
    if (currentRuleIndex < QUESTIONS_PER_RULE1.length - 1) {
      setCurrentRuleIndex(currentRuleIndex + 1);
      console.log("Moving to next rule:", currentRuleIndex);
    } else {
      console.log("All rules completed, submitting results...");
      const result = updatedrules.map((rule) =>
        rule.every((ans) => ans === true)
      );
      const lsgrresult =
        result.length >= 10 && result.slice(0, 10).every((r) => r === true);
      const otherqcmResult =
        result.length >= 20 && result.slice(10, 20).every((r) => r === true);
        console.log("LSGR Result:", otherqcmResult);
      if ( handleretry(otherqcmResult))
          return;
      const payload = {
        sessionId: myParam,
        define: _dfine,
        data: result,
        lsgrResult: lsgrresult ,
        otherqcmResult : otherqcmResult
      };
      await fetch(`${url}/submit-result`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })
        .then(async (response) => {
          if (response.status === 200) {

          } 
        })
        .catch((err) => {
          console.error("Network or server error", err);
        });
      console.log("All rules completed!");
      setfinished(true);
    }
  };

  if (loading) {
    return (
      <div className="p-4 flex justify-center items-center min-h-screen">
        <div className="text-xl font-bold">Loading...</div>
      </div>
    );
  } 


  if (retry) {
    return (
      <div className="p-4 flex justify-center items-center min-h-screen">
        <div className="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg text-center">
        <div className="text-xl font-bold flex">
          {langue === "ar"
            ? "فشلت في الإجابة على السؤال. يرجى المحاولة مرة أخرى."
            : "Vous avez échoué à répondre à la question. Veuillez réessayer."}
        </div>
        <button className=" m-6 p-2 border-2 rounded-2xl bg-orange-500 text-white hover:bg-orange-600 "
        onClick={() => {setRetry(false) ; setCurrentRuleIndex(10)}}> {langue === "ar" ? "إعادة المحاولة" : "Réessayer"}</button>
        </div>
      </div>
    );
  }

  return (
    <>
      {currentRuleIndex == -1 && !finished ? (
        <Define
          onStart={(data) => {
            fetchData(data);
          }}
        />
      ) : currentRuleIndex < 10 && !finished ? (
        <Regles
          setAnswer={setAnswer}
          questions={rules[currentRuleIndex]}
          title={titles[currentRuleIndex]}
          choices={choice[currentRuleIndex] as unknown as any}
          regleIndex={currentRuleIndex +1}
          onRuleComplete={handleRuleComplete}
          rule={rules}
          arabic={langue === "ar"}
        />
      ) : currentRuleIndex < 20 && !finished ? (
       <Qcm
         setAnswer={setAnswer}
         questions={rules[currentRuleIndex]}
         title={titles[currentRuleIndex]}
         choices={choice[currentRuleIndex] as unknown as any}
         regleIndex={currentRuleIndex + 1}
         onRuleComplete={handleRuleComplete}
         rule={rules}
         arabic={langue === "ar"}
       />
      ) : (
        <div className="p-4 flex justify-center items-center min-h-screen">
          <div className="text-xl font-bold">
            {langue === "ar"
              ? "شكرا لمشاركتك! لقد أكملت الاختبار."
              : "Merci pour votre participation ! Vous avez terminé le quiz."}
          </div>
        </div>
      )}
    </>
  );
}

export default Quiz;
