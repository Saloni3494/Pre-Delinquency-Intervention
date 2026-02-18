class PreDelinquencyModel:

    def __init__(self, model):
        self.model = model

    def preprocess(self, input_df):
        # scaling, encoding etc
        return processed_df

    def predict(self, input_df):
        processed = self.preprocess(input_df)
        prob = self.model.predict_proba(processed)[:,1]
        return prob
