import { OutlinedInput, Typography } from '@mui/material';
import { NLP } from '@/modules/models/root-cause-analysis';
import CollapsibleNLP from '../collapsible/collapsible-nlp';
import MagnifyingGlassIcon from '@/components/system/Icon/MagnifyingGlassIcon';
import EmptyIcon from '@/components/system/Icon/EmptyIcon';
import { ChangeEvent, useEffect, useState } from 'react';
import { GetRootCauseAnalysisSearchIncident } from '@/modules/usecases/root-cause-analysis';

interface NLPPanelProps {
  nlpData: { data_source: string; service: string; nlps: NLP[] } | null;
}

const NLPPanel = ({ nlpData }: NLPPanelProps) => {
  const [searchValue, setSearchValue] = useState("");
  const [data, setData] = useState<{
    nlpList: NLP[] | null;
    fromTree: boolean;
  }>({
    nlpList: null,
    fromTree: true,
  });
  const [tempTitle, setTempTitle] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    setData({
      nlpList: nlpData?.nlps ?? [],
      fromTree: true,
    });
    setSearchValue("");
  }, [nlpData]);

  const handleSearch = (e: ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    setSearchValue(e.currentTarget.value);
    if (errorMessage) setErrorMessage(""); // Clear error message when typing
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault(); // Prevent form submission or other default actions

      if (searchValue.length < 2) {
        setErrorMessage("Search must be at least 2 characters long.");
        return;
      }

      setErrorMessage("");
      setIsLoading(true); // Show skeleton loader

      GetRootCauseAnalysisSearchIncident({ search: searchValue })
        .then((res) => {
          setData({
            nlpList:
              res.data?.map((d) => ({
                action: d.action_item,
                description: d.deskripsi_insiden,
                lesson_learned: d.lesson_learned,
                name: d.nama_insiden,
                resolution: d.resolusi_root_cause,
                time: d.time
              })) ?? [],
            fromTree: false,
          });
          setTempTitle(searchValue);
        })
        .finally(() => {
          setIsLoading(false); // Hide skeleton loader
        });
    }
  };

  return (
    <div className="rounded-lg p-6 w-full flex flex-col gap-[15px] card-style">
      <div className='flex justify-between'>
        <Typography fontWeight={700} fontSize="18px" color="white">
          Related Incident
        </Typography>
        <div className="flex flex-col">
          <OutlinedInput
            value={searchValue}
            placeholder="Search related incident..."
            type="text"
            className="h-[38px] w-[433px] bg-[hsla(0,0%,100%,0.05)] text-white font-semibold text-sm !text-white"
            startAdornment={<MagnifyingGlassIcon className="mr-2" />}
            onChange={handleSearch}
            onKeyDown={handleKeyDown}
          />
          {errorMessage && (
            <Typography className="text-red-500 text-sm mt-1">
              {errorMessage}
            </Typography>
          )}
        </div>
      </div>


      {isLoading && (
        <div className="mt-4 w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin self-center"></div>

      )}

      {!isLoading && data.nlpList?.length === 0 && (
        <div className="flex flex-col gap-4 justify-center items-center">
          <EmptyIcon />
          <Typography
            fontWeight={600}
            fontSize="14px"
            color="hsla(0, 0%, 100%, 0.5)"
          >
            Oops! We couldn't find any related incidents. Please try a manual
            search to explore more details.
          </Typography>
        </div>
      )}

      {!isLoading &&
        data.nlpList?.map((nlp, idx) => (
          <CollapsibleNLP
            key={`${nlp.name}-${nlp.action}-${nlp.description}-${nlp.lesson_learned}-${nlp.resolution}-${nlp.time}`}
            title={nlp.name}
            data={nlp}
            badge={idx === 0 ? "most_related" : "additional"}
            isOpen={idx === 0}
            showBadge={data.fromTree}
          />
        ))}
    </div>
  );
};

export default NLPPanel;
